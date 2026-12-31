"""In the running game: a picture from every camera of a job of `blood_render import`, and the path of the soft bones.

Not Blood: it must run inside Unreal's own Python, once a frame. `unreal.blood` starts it and judges what it writes.

  UnrealEditor.exe My.uproject <level> -game -UseFixedTimeStep -FPS=60 -ExecCmds="py ue_bridge/play.py" -BloodJob="C:/full/path/job.json"
"""
import json
import re
import traceback

import unreal

JOB = json.load(open(re.search(r'-BloodJob="?([^"]+?\.json)', unreal.SystemLibrary.get_command_line()).group(1), encoding="utf-8"))
SETTLE, HZ, SECONDS = 90, 60, 4
G, W = unreal.GameplayStatics, unreal.RelativeTransformSpace.RTS_WORLD
xyz = lambda v: [v.x, v.y, v.z]


def steps():
    """One frame between two yields."""
    name = JOB["level"].split("/")[-1]
    world = None
    while not world:
        yield
        world = unreal.find_object(None, f"{JOB['level']}.{name}")
    run = lambda c: unreal.SystemLibrary.execute_console_command(world, c)
    for c in ("DisableAllScreenMessages", "r.MotionBlurQuality 0", "t.MaxFPS 0"):
        run(c)
    pawn = G.get_player_pawn(world, 0)
    if pawn:
        pawn.set_actor_hidden_in_game(True)
    eye = G.get_all_actors_of_class(world, unreal.CameraActor)[0]
    eye.root_component.set_mobility(unreal.ComponentMobility.MOVABLE)
    G.get_player_controller(world, 0).set_view_target_with_blend(eye)
    for q in JOB["cameras"]:
        turn = unreal.MathLibrary.make_rot_from_xz(unreal.Vector(*q["ahead"]), unreal.Vector(*q["up"]))
        eye.set_actor_location_and_rotation(unreal.Vector(*q["at"]), turn, False, True)
        eye.camera_component.set_editor_property("field_of_view", q["fov"])
        eye.camera_component.set_editor_property("aspect_ratio", q["w"] / q["h"])
        run(f"r.SetRes {q['w']}x{q['h']}w")
        for _ in range(SETTLE):
            yield
        run(f"Shot filename=\"{JOB['out']}/{q['name']}.png\"")
        for _ in range(5):
            yield
    if not JOB["play"]:
        return []
    people = [a.skeletal_mesh_component for a in G.get_all_actors_of_class(world, unreal.SkeletalMeshActor)]
    clip = unreal.load_asset(JOB["play"])
    swings = []
    for c in people:
        c.play_animation(clip, True)
        n = c.get_skeletal_mesh_asset().get_name()
        for bone in json.load(open(f"{JOB['folder']}/{n}.json", encoding="utf-8"))["bones"]:
            swings.append((c, bone, c.get_ref_pose_transform(c.get_bone_index(bone)), dict(piece=n, at=[], down=[], out=[], off=[])))
    for _ in range(HZ * SECONDS):
        yield
        for c, bone, rest, s in swings:
            held = unreal.MathLibrary.compose_transforms(rest, c.get_socket_transform(c.get_parent_bone(bone), W))
            turn = held.rotation.rotator()
            s["at"].append(xyz(held.translation))
            s["down"].append(xyz(unreal.MathLibrary.get_up_vector(turn) * -1.0))
            s["out"].append(xyz(unreal.MathLibrary.get_right_vector(turn) * -1.0))
            s["off"].append(xyz(c.get_socket_transform(bone, W).translation - held.translation))
    return [s for _, _, _, s in swings]


def tick(_):
    out = dict(error="", hz=float(HZ), swings=[])
    try:
        next(work)
        return
    except StopIteration as e:
        out["swings"] = e.value or []
    except Exception as e:
        unreal.log_error(traceback.format_exc())
        out["error"] = f"{type(e).__name__}: {e}"
    unreal.unregister_slate_post_tick_callback(handle)
    json.dump(out, open(f"{JOB['out']}/played.json", "w", encoding="utf-8"))
    unreal.SystemLibrary.execute_console_command(None, "quit")


work = steps()
handle = unreal.register_slate_post_tick_callback(tick)
