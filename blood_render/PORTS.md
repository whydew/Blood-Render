# Repos worth porting to Blood

Checked on GitHub on 2026-12-30: licence files, activity and source layout. Sizes are of the source files named, before trimming. Fifteen, and two files of Unreal, are ported; [STATUS.md](STATUS.md) lists them.

## Port next

Nothing is waiting. The four repos and two Unreal files that stood here are ported, see STATUS.md.

`EpicGames/UnrealEngine` is not public: it needs a GitHub account linked to Epic, and the installed 5.9 has the same source. Code ported from it (`bind.blood` and `spread` in `studio.blood`) may only be shared with other Unreal licensees, so take the open repo where there is one.

Not needed from Unreal: `HairCardsBuilder.cpp` makes cards from hairs, which `strand.blood` already does with GroomLab's method. `TransferBoneWeights.cpp` does the job of `transfer.blood`, and `MeshSimplify.cpp` that of `simplify.blood`.

## Use as they are

Tools and test data, not code to port.

| What | For |
|---|---|
| [Unreal Engine Skills for Claude Code](https://github.com/EpicGames/unreal-engine-skills-for-claude-code-plugin), MIT, with the `ModelContextProtocol` and `AllToolsets` plugins that come with 5.9 | An agent can drive the editor and look at imported characters, as was done for Maya. The engine's `MetaHumanGenerator` toolset also makes and edits MetaHumans |
| [Unreal Groom Alembic Exporter](https://github.com/effectustasi/unreal-groom-alembic-exporter), MIT, made for 5.7 | Getting a Groom back out of Unreal to compare with what `abc.blood` wrote |
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT, and its [glTF copies](https://github.com/ch-bas/rocketbox-threejs) | 115 rigged people with face shapes, to test on someone other than Maya |

## Port when needed

| Repo and licence | Take | When |
|---|---|---|
| [any-hair](https://github.com/baitouwuya/any-hair), Apache-2.0 | `geodesic_and_clumps.cpp`, `strand_rooting.cpp`, `facial_hair.cpp` (108 to 205 KB each) | beards. `shape_hair.blood` does the head with mesh-2-hair's method |
| [blender-gpu-xpbd](https://github.com/baitouwuya/blender-gpu-xpbd), Apache-2.0 | `cloth_hair_module.cpp` (127 KB) | hair needs real physics. The XPBD solver is here, not in any-hair |
| [HairDeck](https://github.com/hyz317/HairDeck), Apache-2.0 | `cards/topology.py` (11 KB) | little to gain: the rest is neural networks. GroomLab's cards look like the better source |
| [Ten Minute Physics](https://github.com/matthias-research/pages) (the cloth demo's file is MIT) and [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics), MIT | XPBD cloth, self-collision | Open Cloth Sim is not enough, or cloth must not pass through itself |
| [ufbx](https://github.com/ufbx/ufbx), MIT or public domain | FBX reading | characters must come in from FBX |
| [xatlas](https://github.com/jpcy/xatlas), MIT | UV unwrapping | we make meshes that have no UVs |

## Leave out

| Repos | Why |
|---|---|
| [DiffLocks](https://github.com/Meshcapade/difflocks), [DECA](https://github.com/yfeng95/DECA), [SMPL-X](https://github.com/vchoutas/smplx) | Non-commercial research only |
| [SAFE-Hair](https://github.com/SAFE-Hair/Code), [Im2Haircut](https://github.com/Vanessik/Im2Haircut) | No licence file, and neural networks |
| MakeHuman and MPFB2 code, CharMorph, MB-Lab | AGPL or GPL code. MakeHuman's CC0 shapes are fine to use |
| [MetaHuman DNA Calibration](https://github.com/EpicGames/MetaHuman-DNA-Calibration), [Unity hair](https://github.com/Unity-Technologies/com.unity.demoteam.hair) | Tied to Epic's and Unity's own licences. OpenRigLogic reads and writes DNA under MIT |
| [frostbitten-hair-webgpu](https://github.com/Scthe/frostbitten-hair-webgpu) | GroomLab's hair light does more, from a repo we already use |
| [Character DNA add-on](https://github.com/poly-hammer/character-dna-addon) | GPL |
| [GNM-to-MetaHuman](https://github.com/wolegequwangge/GNM-to-MetaHuman) | Its own licence excludes Anthropic and names Claude and Claude Code, so leave it alone |
| [BlenderTools](https://github.com/EpicGames/BlenderTools), [metahuman-to-glb](https://github.com/creategamecharacters/metahuman-to-glb), [charbaby](https://github.com/directed-games/charbaby) | MIT, but they are pipelines around Blender |
| [FashionCraft](https://github.com/opopina/fashioncraft), [Digital Salon](https://github.com/digital-salon/Digital-Salon), [gaussian-hair-groom](https://github.com/suterusu-desu/gaussian-hair-groom) | MIT, but whole apps or built for the GPU. GarmentCode and GroomLab cover the parts we need |
| [Perm](https://github.com/c-he/perm), [UniRig](https://github.com/VAST-AI-Research/UniRig), [ComfyUI-HairDeck](https://github.com/visualbruno/ComfyUI-HairDeck) | Good licences, but they are neural networks or wrappers round one |
| [MHR](https://github.com/facebookresearch/MHR), [SOMA-X](https://github.com/NVlabs/SOMA-X) | Apache-2.0 and good, but they do GNM's job |
| Embree, Open Image Denoise, Warp, Newton, ppf-contact-solver, Alembic, LightUSD | Too large, or built for the GPU. The entries above cover what we need from them |

When a port lands, name its repo, commit and licence at the top of the Blood file, and move its row to STATUS.md.
