import tensorflow as tf, numpy as np, onnx, sys
from onnx import helper as H, TensorProto as TP, numpy_helper as NH
QUANT = sys.argv[1] if len(sys.argv) > 1 else 'fp32'   # fp32 | int8 | fp16
r = tf.train.load_checkpoint('model')
V = lambda n: r.get_tensor(n).astype(np.float32)
nodes, inits = [], []
cnt = [0]
def nm(p): cnt[0] += 1; return f'{p}_{cnt[0]}'
def W(name, arr, axis):
    """Gewicht als Initializer; int8: pro Ausgangskanal quantisiert + DequantizeLinear"""
    if QUANT == 'mix' and arr.size > 400000: return Wq(name, arr, axis)
    if QUANT == 'mix': return Wf16(name, arr)
    if QUANT == 'int8': return Wq(name, arr, axis)
    if QUANT == 'fp16': return Wf16(name, arr)
    inits.append(NH.from_array(arr, name)); return name
def Wf16(name, arr):
    inits.append(NH.from_array(arr.astype(np.float16), name + '_h')); nodes.append(H.make_node('Cast', [name + '_h'], [name], to=TP.FLOAT)); return name
def Wq(name, arr, axis):
    if True:
        a = np.moveaxis(arr, axis, 0); amax = np.abs(a.reshape(a.shape[0], -1)).max(1); sc = (amax / 127).astype(np.float32); sc[sc == 0] = 1
        q = np.clip(np.round(a / sc.reshape(-1, *[1]*(a.ndim-1))), -127, 127).astype(np.int8); q = np.moveaxis(q, 0, axis)
        inits.append(NH.from_array(q, name + '_q')); inits.append(NH.from_array(sc, name + '_s')); inits.append(NH.from_array(np.zeros_like(sc, dtype=np.int8), name + '_z'))
        nodes.append(H.make_node('DequantizeLinear', [name + '_q', name + '_s', name + '_z'], [name], axis=axis)); return name
    if QUANT == 'fp16':
        inits.append(NH.from_array(arr.astype(np.float16), name + '_h')); nodes.append(H.make_node('Cast', [name + '_h'], [name], to=TP.FLOAT)); return name
    inits.append(NH.from_array(arr, name)); return name
def B(name, arr): inits.append(NH.from_array(arr.astype(np.float32), name)); return name
def conv(x, k):   # TF conv2d_k: 5x5 stride 2 same
    w = V(f'conv2d{"_"+str(k) if k else ""}/kernel'); b = V(f'conv2d{"_"+str(k) if k else ""}/bias')
    wn = W(f'cw{k}', np.transpose(w, (3, 2, 0, 1)).copy(), 0); bn = B(f'cb{k}', b); o = nm('conv')
    nodes.append(H.make_node('Conv', [x, wn, bn], [o], kernel_shape=[5, 5], strides=[2, 2], pads=[1, 1, 2, 2])); return o
def deconv(x, k):
    s = f'conv2d_transpose{"_"+str(k) if k else ""}'
    w = V(s + '/kernel'); b = V(s + '/bias')   # [kh,kw,out,in]
    wn = W(f'dw{k}', np.transpose(w, (3, 2, 0, 1)).copy(), 1); bn = B(f'db{k}', b); o = nm('deconv')
    nodes.append(H.make_node('ConvTranspose', [x, wn, bn], [o], kernel_shape=[5, 5], strides=[2, 2], pads=[1, 1, 2, 2])); return o
def bn(x, k, eps=1e-3):
    s = f'batch_normalization{"_"+str(k) if k else ""}'
    g, be, m, v = V(s+'/gamma'), V(s+'/beta'), V(s+'/moving_mean'), V(s+'/moving_variance')
    o = nm('bn'); nodes.append(H.make_node('BatchNormalization', [x, B(s+'g', g), B(s+'b', be), B(s+'m', m), B(s+'v', v)], [o], epsilon=eps)); return o
def elu(x): o = nm('elu'); nodes.append(H.make_node('Elu', [x], [o], alpha=1.0)); return o
def cat(a, b): o = nm('cat'); nodes.append(H.make_node('Concat', [a, b], [o], axis=1)); return o
outs = []
for i in range(4):
    c, d, bb = 7 * i, 6 * i, 12 * i
    x = 'mix'; convs = []
    for l in range(6):
        cv = conv(x, c + l); convs.append(cv)
        x = elu(bn(cv, bb + l))
    u = convs[5]
    for l in range(6):
        u = deconv(u, d + l); u = elu(u); u = bn(u, bb + 6 + l)
        if l < 5: u = cat(convs[4 - l], u)
    w = V(f'conv2d_{c+6}/kernel'); b = V(f'conv2d_{c+6}/bias')
    o = nm('mask'); nodes.append(H.make_node('Conv', [u, W(f'fw{i}', np.transpose(w, (3, 2, 0, 1)).copy(), 0), B(f'fb{i}', b)], [o], kernel_shape=[4, 4], dilations=[2, 2], pads=[3, 3, 3, 3]))
    sg = nm('sig'); nodes.append(H.make_node('Sigmoid', [o], [sg]))
    mm = nm('mul'); nodes.append(H.make_node('Mul', [sg, 'mix'], [mm]))
    # Stereo zusammenfassen → [1,1,512,1024]
    rm = nm('mean'); nodes.append(H.make_node('ReduceMean', [mm], [rm], axes=[1], keepdims=1))
    outs.append(rm)
nodes.append(H.make_node('Concat', outs, ['stems'], axis=1))
g = H.make_graph(nodes, 'quasar_ki', [H.make_tensor_value_info('mix', TP.FLOAT, [1, 2, 512, 1024])], [H.make_tensor_value_info('stems', TP.FLOAT, [1, 4, 512, 1024])], inits)
m = H.make_model(g, opset_imports=[H.make_opsetid('', 13)]); m.ir_version = 8
onnx.checker.check_model(m)
onnx.save(m, f'quasar_{QUANT}.onnx')
import os; print(QUANT, os.path.getsize(f'quasar_{QUANT}.onnx') / 1e6, 'MB')
