; What a graphics card runs around the Blood code: where OptiX enters, how a ray is asked for, and the card's own maths.
; Not Blood: Blood has no words for OptiX' entry points and built-in calls. card_link.blood fills in the names in capitals.
target datalayout = "e-i64:64-i128:128-v16:16-v32:32-n16:32:64"
target triple = "nvptx64-nvidia-cuda"
%Ask = type { ptr, ptr, ptr, ptr, ptr, i64, ptr, i64, i64, i64, ptr, i64 }
@card = external addrspace(4) externally_initialized global %Ask, align 8
declare fastcc i8 @CARD_TIE(ptr, ptr, ptr, ptr, i64, ptr)
declare fastcc i8 @LOOK_ON(ptr, ptr, ptr, i64, i64, i64, ptr)
declare fastcc i8 @CARD_BOX(ptr, i1, i64, ptr)
declare fastcc i1 @CARD_STRAND(ptr, i32, ptr, ptr, float, float, ptr)
declare float @llvm.nvvm.sin.approx.ftz.f(float)
declare float @llvm.nvvm.cos.approx.ftz.f(float)
declare float @llvm.nvvm.ex2.approx.ftz.f(float)
declare float @llvm.nvvm.lg2.approx.ftz.f(float)
declare float @llvm.minnum.f32(float, float)
declare float @llvm.maxnum.f32(float, float)
define linkonce_odr hidden fastcc float @card_sin(float %x) alwaysinline { %r = call float @llvm.nvvm.sin.approx.ftz.f(float %x)
  ret float %r }
define linkonce_odr hidden fastcc float @card_cos(float %x) alwaysinline { %r = call float @llvm.nvvm.cos.approx.ftz.f(float %x)
  ret float %r }
define linkonce_odr hidden fastcc float @card_exp(float %x) alwaysinline { %y = fmul float %x, 0x3FF7154760000000
  %r = call float @llvm.nvvm.ex2.approx.ftz.f(float %y)
  ret float %r }
define linkonce_odr hidden fastcc float @card_ln(float %x) alwaysinline { %y = call float @llvm.nvvm.lg2.approx.ftz.f(float %x)
  %r = fmul float %y, 0x3FE62E4300000000
  ret float %r }
define linkonce_odr hidden fastcc float @card_pow(float %x, float %e) alwaysinline { %y = call float @llvm.nvvm.lg2.approx.ftz.f(float %x)
  %z = fmul float %y, %e
  %r = call float @llvm.nvvm.ex2.approx.ftz.f(float %z)
  ret float %r }
define linkonce_odr hidden fastcc float @card_min(float %x, float %y) alwaysinline { %r = call float @llvm.minnum.f32(float %x, float %y)
  ret float %r }
define linkonce_odr hidden fastcc float @card_max(float %x, float %y) alwaysinline { %r = call float @llvm.maxnum.f32(float %x, float %y)
  ret float %r }
define linkonce_odr hidden void @__blood_trap_bounds(ptr %a, i64 %b, i64 %c) alwaysinline { unreachable }
define linkonce_odr hidden void @__blood_trap_integer_overflow(ptr %a) alwaysinline { unreachable }
define linkonce_odr hidden void @__blood_trap_division_by_zero(ptr %a) alwaysinline { unreachable }
define linkonce_odr hidden void @__blood_trap_bounds_check(ptr %a) alwaysinline { unreachable }
define linkonce_odr hidden void @__blood_trap_shift_out_of_bounds(ptr %a) alwaysinline { unreachable }
define linkonce_odr hidden fastcc i1 @CARD_RAY(i64 %tree, ptr %o, ptr %d, float %near, float %far, float %clear, i1 %any, ptr %out) alwaysinline {
  %ox = load float, ptr %o
  %oyp = getelementptr float, ptr %o, i64 1
  %oy = load float, ptr %oyp
  %ozp = getelementptr float, ptr %o, i64 2
  %oz = load float, ptr %ozp
  %dx = load float, ptr %d
  %dyp = getelementptr float, ptr %d, i64 1
  %dy = load float, ptr %dyp
  %dzp = getelementptr float, ptr %d, i64 2
  %dz = load float, ptr %dzp
  %fl = select i1 %any, i32 5, i32 1
  %cl = bitcast float %clear to i32
  %bare = fcmp oge float %clear, 0x46293E5940000000
  %mask = select i1 %bare, i32 1, i32 255
  %p = call { i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32 } asm sideeffect "call ($0,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31),_optix_hitobject_traverse,($32,$33,$34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44,$45,$46,$47,$48,$49,$50,$51,$52,$53,$54,$55,$56,$57,$58,$59,$60,$61,$62,$63,$64,$65,$66,$67,$68,$69,$70,$71,$72,$73,$74,$75,$76,$77,$78,$79,$80);", "=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,r,l,f,f,f,f,f,f,f,f,f,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,~{memory}"(i32 0, i64 %tree, float %ox, float %oy, float %oz, float %dx, float %dy, float %dz, float %near, float %far, float 0.0, i32 %mask, i32 %fl, i32 0, i32 1, i32 0, i32 1, i32 %cl, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef)
  %h = call i32 asm sideeffect "call ($0), _optix_hitobject_is_hit,();", "=r"()
  %c = icmp ne i32 %h, 0
  br i1 %c, label %hit, label %end
hit:
  %t = call float asm sideeffect "call ($0), _optix_hitobject_get_ray_tmax,();", "=f"()
  %i = call i32 asm sideeffect "call ($0), _optix_hitobject_get_primitive_idx,();", "=r"()
  %u = call i32 asm sideeffect "call ($0), _optix_hitobject_get_attribute,($1);", "=r,r"(i32 0)
  %v = call i32 asm sideeffect "call ($0), _optix_hitobject_get_attribute,($1);", "=r,r"(i32 1)
  store float %t, ptr %out
  %q1 = getelementptr i32, ptr %out, i64 1
  store i32 %i, ptr %q1
  %q2 = getelementptr i32, ptr %out, i64 2
  store i32 %u, ptr %q2
  %q3 = getelementptr i32, ptr %out, i64 3
  store i32 %v, ptr %q3
  %k = call i32 asm sideeffect "call ($0), _optix_hitobject_get_hitkind,();", "=r"()
  %hair = icmp ult i32 %k, 128
  br label %end
end:
  %is = phi i1 [ %hair, %hit ], [ false, %0 ]
  ret i1 %is
}
define linkonce_odr hidden fastcc i8 @CARD_ROUND(i64 %tree, ptr %o, ptr %near) alwaysinline {
  %ox = load float, ptr %o
  %oyp = getelementptr float, ptr %o, i64 1
  %oy = load float, ptr %oyp
  %ozp = getelementptr float, ptr %o, i64 2
  %oz = load float, ptr %ozp
  %at = ptrtoint ptr %near to i64
  %lo = trunc i64 %at to i32
  %up = lshr i64 %at, 32
  %hi = trunc i64 %up to i32
  %p = call { i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32, i32 } asm sideeffect "call ($0,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31),_optix_hitobject_traverse,($32,$33,$34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44,$45,$46,$47,$48,$49,$50,$51,$52,$53,$54,$55,$56,$57,$58,$59,$60,$61,$62,$63,$64,$65,$66,$67,$68,$69,$70,$71,$72,$73,$74,$75,$76,$77,$78,$79,$80);", "=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,=r,r,l,f,f,f,f,f,f,f,f,f,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,r,~{memory}"(i32 0, i64 %tree, float %ox, float %oy, float %oz, float 0.0, float 0.0, float 1.0, float 0.0, float 0x3EE4F8B580000000, float 0.0, i32 255, i32 5, i32 2, i32 1, i32 0, i32 2, i32 %lo, i32 %hi, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef, i32 undef)
  ret i8 0
}
declare fastcc i1 @CARD_EDGE(ptr, i32, ptr, ptr)
define ptx_kernel void @__intersection__edge() {
  %w = load ptr, ptr addrspace(4) @card
  %i = call i32 asm "call ($0), _optix_read_primitive_idx, ();", "=r"()
  %o = alloca [3 x float]
  %o0 = call float asm "call ($0), _optix_get_object_ray_origin_x, ();", "=f"()
  store float %o0, ptr %o
  %o1 = call float asm "call ($0), _optix_get_object_ray_origin_y, ();", "=f"()
  %op1 = getelementptr float, ptr %o, i64 1
  store float %o1, ptr %op1
  %o2 = call float asm "call ($0), _optix_get_object_ray_origin_z, ();", "=f"()
  %op2 = getelementptr float, ptr %o, i64 2
  store float %o2, ptr %op2
  %lo = call i32 asm "call ($0), _optix_get_payload, ($1);", "=r,r"(i32 0)
  %hi = call i32 asm "call ($0), _optix_get_payload, ($1);", "=r,r"(i32 1)
  %l = zext i32 %lo to i64
  %h = zext i32 %hi to i64
  %u = shl i64 %h, 32
  %a = or i64 %u, %l
  %near = inttoptr i64 %a to ptr
  %c = call fastcc i1 @CARD_EDGE(ptr %w, i32 %i, ptr %o, ptr %near)
  br i1 %c, label %hit, label %end
hit:
  %r = call i32 asm sideeffect "call ($0), _optix_report_intersection_2, ($1, $2, $3, $4);", "=r,f,r,r,r"(float 0x3ED4F8B580000000, i32 0, i32 0, i32 0)
  br label %end
end:
  ret void
}
define ptx_kernel void @__miss__none() { ret void }
define ptx_kernel void @__intersection__hair() {
  %w = load ptr, ptr addrspace(4) @card
  %i = call i32 asm "call ($0), _optix_read_primitive_idx, ();", "=r"()
  %o = alloca [3 x float]
  %d = alloca [3 x float]
  %out = alloca [4 x i32]
  %o0 = call float asm "call ($0), _optix_get_object_ray_origin_x, ();", "=f"()
  %op0 = getelementptr float, ptr %o, i64 0
  store float %o0, ptr %op0
  %o1 = call float asm "call ($0), _optix_get_object_ray_origin_y, ();", "=f"()
  %op1 = getelementptr float, ptr %o, i64 1
  store float %o1, ptr %op1
  %o2 = call float asm "call ($0), _optix_get_object_ray_origin_z, ();", "=f"()
  %op2 = getelementptr float, ptr %o, i64 2
  store float %o2, ptr %op2
  %d0 = call float asm "call ($0), _optix_get_object_ray_direction_x, ();", "=f"()
  %dp0 = getelementptr float, ptr %d, i64 0
  store float %d0, ptr %dp0
  %d1 = call float asm "call ($0), _optix_get_object_ray_direction_y, ();", "=f"()
  %dp1 = getelementptr float, ptr %d, i64 1
  store float %d1, ptr %dp1
  %d2 = call float asm "call ($0), _optix_get_object_ray_direction_z, ();", "=f"()
  %dp2 = getelementptr float, ptr %d, i64 2
  store float %d2, ptr %dp2

  %n = call float asm "call ($0), _optix_get_ray_tmin, ();", "=f"()
  %f = call float asm "call ($0), _optix_get_ray_tmax, ();", "=f"()
  %cb = call i32 asm "call ($0), _optix_get_payload, ($1);", "=r,r"(i32 0)
  %clear = bitcast i32 %cb to float
  %from = call float @llvm.maxnum.f32(float %n, float %clear)
  %c = call fastcc i1 @CARD_STRAND(ptr %w, i32 %i, ptr %o, ptr %d, float %from, float %f, ptr %out)
  br i1 %c, label %hit, label %end
hit:
  %t = load float, ptr %out
  %q2 = getelementptr i32, ptr %out, i64 2
  %u = load i32, ptr %q2
  %q3 = getelementptr i32, ptr %out, i64 3
  %v = load i32, ptr %q3
  %r = call i32 asm sideeffect "call ($0), _optix_report_intersection_2, ($1, $2, $3, $4);", "=r,f,r,r,r"(float %t, i32 0, i32 %u, i32 %v)
  br label %end
end:
  ret void
}
define ptx_kernel void @__raygen__all() {
  %x32 = call i32 asm "call ($0), _optix_get_launch_index_x, ();", "=r"()
  %y32 = call i32 asm "call ($0), _optix_get_launch_index_y, ();", "=r"()
  %x = zext i32 %x32 to i64
  %y = zext i32 %y32 to i64
  %a = load %Ask, ptr addrspace(4) @card
  %w = extractvalue %Ask %a, 0
  %aid = extractvalue %Ask %a, 1
  %ask = extractvalue %Ask %a, 2
  %tal = extractvalue %Ask %a, 3
  %lst = extractvalue %Ask %a, 4
  %lsn = extractvalue %Ask %a, 5
  %pla = extractvalue %Ask %a, 6
  %mode = extractvalue %Ask %a, 7
  %till = extractvalue %Ask %a, 8
  %wide = extractvalue %Ask %a, 9
  %hairs = extractvalue %Ask %a, 10
  %row = mul i64 %y, %wide
  %at = add i64 %row, %x
  switch i64 %mode, label %look [ i64 0, label %tie
                                   i64 2, label %box
                                   i64 3, label %box ]
tie:
  %ps = alloca { ptr, i64 }
  store ptr %tal, ptr %ps
  %pn = getelementptr i8, ptr %ps, i64 8
  store i64 %till, ptr %pn
  %r0 = call fastcc i8 @CARD_TIE(ptr %w, ptr %aid, ptr %pla, ptr %lst, i64 %lsn, ptr %ps)
  ret void
box:
  %edges = icmp eq i64 %mode, 3
  %in = icmp ult i64 %at, %till
  br i1 %in, label %box2, label %end
box2:
  %bo = getelementptr [24 x i8], ptr %tal, i64 %at
  %r1 = call fastcc i8 @CARD_BOX(ptr %w, i1 %edges, i64 %at, ptr %bo)
  ret void
look:
  %t = getelementptr [80 x i8], ptr %tal, i64 %at
  %r2 = call fastcc i8 @LOOK_ON(ptr %w, ptr %aid, ptr %ask, i64 %x, i64 %y, i64 %till, ptr %t)
  ret void
end:
  ret void
}

define linkonce_odr hidden fastcc i1 @HAS_IT(ptr %aid, i32 %what) alwaysinline {
  %h = load i32, ptr addrspace(4) getelementptr (%Ask, ptr addrspace(4) @card, i32 0, i32 11)
  %a = and i32 %h, %what
  %c = icmp ne i32 %a, 0
  ret i1 %c
}
