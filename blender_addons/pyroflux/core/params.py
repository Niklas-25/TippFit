"""Plain parameter containers. No reference to Blender data is ever stored in them."""
from dataclasses import dataclass, field

import numpy as np
from mathutils import Matrix, Vector

SHAPES = {'SPHERE': 0, 'BOX': 1, 'CYLINDER': 2, 'CONE': 3, 'TORUS': 4, 'MESH': 5}
FORCES = {'LINE': 0, 'POINT': 1, 'TOROIDAL': 2, 'NOISE': 3, 'DRAG': 4, 'WIND': 5, 'HARMONIC': 6, 'FIELD': 7}
EMISSION = {'REPLACE': 0, 'ADD': 1, 'CLAMPED': 2}


@dataclass
class MeshData:
    """Triangles in object space. The scale is applied, except for a uniform part kept in Shape.scale."""
    key: object  # changes with the content
    tris: np.ndarray  # [n, 3, 3] in metres
    velocity: np.ndarray | None  # [n, 3] in m/s, None when the mesh does not deform
    lo: Vector
    hi: Vector
    closed: bool
    voxel: float  # resolution the distance field needs [m]
    thickness: float = 0.0  # mean wall thickness of a closed mesh [m]


@dataclass
class Shape:
    kind: str = 'SPHERE'
    rigid: Matrix = field(default_factory=Matrix)  # world matrix without scale, at the shape centre
    ext: Vector = field(default_factory=lambda: Vector((1, 1, 1)))  # half extents [m]
    motion: Matrix = field(default_factory=Matrix)  # previous world matrix @ inverse current one
    mesh: MeshData | None = None  # only for MESH, `rigid` is then the object origin
    hollow: bool = False  # collide with the surface only, not with the inside
    scale: float = 1.0  # uniform scale of `mesh`, so that copies of different size share one distance field
    around: str = ""  # name of an object that surrounds an emitter, for a hint in the panel


@dataclass
class Emitter:
    shape: Shape
    smoke: float = 0.0
    temperature: float = 1500.0  # [K]
    fuel: float = 1.0
    mode: str = 'REPLACE'
    limit: float = 1.0
    pressure: float = 0.0
    core: float = 1.0  # hot part of the shape, 1 is all of it
    velocity: Vector = field(default_factory=Vector)  # world space [m/s]
    use_velocity: bool = False
    inherit: float = 0.0
    softness: float = 1.0
    noise: float = 0.0
    noise_scale: float = 0.25
    surface: float = 0.0  # thickness of an emitting shell [m], 0 fills the shape
    solid: bool = False  # the shape is an obstacle, too


@dataclass
class Force:
    kind: str = 'LINE'
    location: Vector = field(default_factory=Vector)
    axis: Vector = field(default_factory=lambda: Vector((0, 0, 1)))
    push: float = 1.0  # [m/s^2], for DRAG [1/s], for WIND [m/s]
    twist: float = 0.0
    repel: float = 0.0
    ring: float = 0.5  # radius of the toroidal force [m]
    radius: float = 0.0  # falloff distance [m], 0 affects the whole domain
    falloff: float = 1.0
    noise_scale: float = 0.5
    noise_speed: float = 1.0
    seed: int = 0
    chaos: float = 0.0  # varies the strength with noise
    # 1 restricts the force to smoke and fire. A radial force on all of the air has no effect: it is free of
    # curl, so the pressure cancels it.
    mask: float = 0.0
    speed_limit: float = 0.0  # [m/s] the force alone cannot make the flow faster, 0 is unlimited
    power_law: bool = False  # falloff of Blender's force fields
    min_distance: float = 0.0  # [m], for power_law


@dataclass
class Light:
    """`vector` is a position for local lights, otherwise the direction towards the light."""
    vector: Vector
    color: tuple
    local: bool


@dataclass
class SimParams:
    time_scale: float = 1.0
    substeps: int = 1
    advection: str = 'SHARP'
    vel_advection: str = 'FAST'
    cycles: int = 2
    smooth_iterations: int = 2
    reuse_pressure: bool = True
    gravity: float = 9.81
    buoyancy: float = 0.6  # fraction of gravity per 1000 K
    weight: float = 0.05  # fraction of gravity per unit of smoke
    vorticity: float = 6.0
    turbulence: float = 3.0
    turbulence_scale: float = 0.5
    turbulence_speed: float = 1.0
    shredding: float = 0.0
    shred_temp: float = 1200.0
    damping: float = 0.05
    ignition: float = 600.0
    burn_rate: float = 7.0
    needs_air: float = 0.9  # 0: the fuel brings its own air, 1: it burns only where it mixes with the surrounding air
    blue_base: float = 0.3  # delay of the soot, fresh fuel burns blue
    mixing: float = 4.0  # diffusion of heat, fuel and flame [cm^2/s]
    heat: float = 3000.0
    flame_gain: float = 1.0
    burn_smoke: float = 0.05
    extinction: float = 900.0
    soot: float = 0.4
    blast: float = 0.0  # gas per unit of burnt fuel, as a multiple of the space it took
    expansion: float = 1.0
    absorption: float = 5.0  # [1/m] of dense soot and smoke, keeps the radiation inside of thick flames
    radiation: float = 0.5  # cooling by the glow, a flame of 1000 K loses this many 1000 K per second, 2000 K 16 times more
    # fraction lost per second (*) and absolute loss per second (-)
    smoke_fade: float = 0.1
    temperature_fade: float = 0.6
    fuel_fade: float = 0.1
    flame_fade: float = 0.6
    smoke_loss: float = 0.02
    fuel_loss: float = 0.0
    flame_loss: float = 0.0
    closed_lo: tuple = (0, 0, 1)
    closed_hi: tuple = (0, 0, 0)
    sparks: int = 0
    spark_rate: float = 1.0
    spark_life: float = 1.5
    spark_speed: float = 0.6
    spark_drag: float = 3.0
    spark_gravity: float = 2.0


@dataclass
class RenderParams:
    density: float = 12.0
    smoke_color: tuple = (0.75, 0.75, 0.78)
    ambient: tuple = (0.25, 0.28, 0.35)
    shadow: float = 1.0
    shadow_steps: int = 24
    unlit: bool = False
    step_size: float = 1.0
    flame_low: tuple = (1.0, 0.03, 0.002)
    flame_mid: tuple = (1.0, 0.16, 0.01)
    flame_high: tuple = (1.0, 0.45, 0.1)
    use_blackbody: bool = False
    blackbody_scale: float = 1.0
    flame_opacity: float = 40.0  # what glows also absorbs, so that flames hide each other [1/m]
    flame_temp: tuple = (700.0, 1600.0)  # colour mapping range [K]
    glow_contrast: float = 3.5  # soot glows much brighter when it is hotter
    fuel_glow: float = 0.001  # blue light of the burning fuel
    fuel_color: tuple = (0.06, 0.22, 1.0)
    ignition: float = 600.0  # the same as in SimParams
    needs_air: float = 0.9
    flame_intensity: float = 200.0
    fire_light: float = 2.0
    exposure: float = 1.0
    spark_size: float = 2.5
    lights: list = field(default_factory=list)


@dataclass(frozen=True)
class Grid:
    """A box of cubic voxels, standing on the floor of the domain object."""
    dims: tuple
    voxel: float
    to_world: Matrix  # voxel units -> world

    @classmethod
    def fit(cls, rigid, size, resolution, limit=1024):
        """`rigid`: domain matrix without scale (centre), `size`: extents [m]. Sides are multiples of 16."""
        size = [max(float(s), 1e-3) for s in size]
        h = max(size) / max(16, int(resolution))
        dims = tuple(min(limit, max(16, 16 * int(s / h / 16 + 0.5))) for s in size)
        corner = Vector((-0.5 * dims[0] * h, -0.5 * dims[1] * h, -0.5 * size[2]))
        return cls(dims, h, rigid @ Matrix.Translation(corner) @ Matrix.Scale(h, 4))

    @property
    def cells(self):
        return self.dims[0] * self.dims[1] * self.dims[2]


@dataclass
class Frame:
    """Everything the solver needs to advance one frame."""
    grid: Grid
    sim: SimParams
    fps: float = 24.0
    emitters: list = field(default_factory=list)
    colliders: list = field(default_factory=list)  # of Shape
    forces: list = field(default_factory=list)
