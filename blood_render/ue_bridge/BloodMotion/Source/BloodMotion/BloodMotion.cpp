#include "BloodMotion.h"

#include "AnimNode_RigLogic.h"
#include "Animation/AnimInstanceProxy.h"
#include "Animation/AnimNode_LinkedInputPose.h"
#include "Animation/Skeleton.h"
#include "Components/SkeletalMeshComponent.h"
#include "DNA.h"
#include "DNAAssetUserData.h"
#include "Engine/SkeletalMesh.h"
#include "GroomComponent.h"
#include "Modules/ModuleManager.h"

IMPLEMENT_MODULE(FDefaultModuleImpl, BloodMotion)

// Unreal gives a post-process its pose through this member, which only an animation blueprint can set. Naming a private
// member in an explicit instantiation is allowed, and spares every mesh a blueprint with two nodes.
FAnimNode_LinkedInputPose*& PoseGiven(FAnimInstanceProxy& Proxy);
template <FAnimNode_LinkedInputPose* FAnimInstanceProxy::*Member>
struct TOpen
{
	friend FAnimNode_LinkedInputPose*& PoseGiven(FAnimInstanceProxy& Proxy) { return Proxy.*Member; }
};
template struct TOpen<&FAnimInstanceProxy::DefaultLinkedInstanceInputNode>;

struct FSwing
{
	FVector Seen[2];	// where the skeleton holds it, made softer twice
	FVector At;
	FVector Speed;
	bool bStarted = false;
};

struct FBloodMotionProxy : public FAnimInstanceProxy
{
	FBloodMotionProxy(UAnimInstance* Instance) : FAnimInstanceProxy(Instance) { Helpers.AnimSequence.SetLinkNode(&Given); }

	virtual void Initialize(UAnimInstance* Instance) override
	{
		FAnimInstanceProxy::Initialize(Instance);
		PoseGiven(*this) = &Given;
		const USkeletalMeshComponent* Component = Instance->GetSkelMeshComponent();
		USkeletalMesh* Mesh = Component ? Component->GetSkeletalMeshAsset() : nullptr;
		const UBloodMotionData* Data = Mesh ? Mesh->GetAssetUserData<UBloodMotionData>() : nullptr;
		Bones = Data ? Data->Bones : TArray<FName>();
		Swings.Reset();
		Swings.SetNum(Bones.Num());
		if (Data) { Hz = FMath::Max(0.1f, Data->Hz); Calm = Data->Calm; Most = FMath::Max(0.01f, Data->Most); }
		// people in a row do not blink together
		Chance.Initialize(Instance->GetOwningActor() ? GetTypeHash(Instance->GetOwningActor()->GetFName()) : 1);
		NextBlink = Chance.FRandRange(0.5f, 4.f);
	}

	virtual void PreUpdate(UAnimInstance* Instance, float Seconds) override
	{
		FAnimInstanceProxy::PreUpdate(Instance, Seconds);
		Passed += Seconds;
	}

	virtual FAnimNode_Base* GetCustomRootNode() override { return &Helpers; }
	virtual void GetCustomNodes(TArray<FAnimNode_Base*>& Out) override { Out.Append({ &Given, &Helpers }); }

	virtual bool Evaluate(FPoseContext& Output) override
	{
		EvaluateAnimationNode(Output);
		const float Seconds = Passed;
		Passed = 0.f;
		for (int32 i = 0; i < Bones.Num(); ++i) { Swing(Output.Pose, Bones[i], Swings[i], Seconds); }
		Blink(Output.Curve, Seconds);
		return true;
	}

private:
	/** `swings` of sway.blood, a frame at a time. */
	void Swing(FCompactPose& Pose, FName Bone, FSwing& S, float Seconds) const
	{
		const FBoneContainer& All = Pose.GetBoneContainer();
		const int32 Index = All.GetPoseBoneIndexForBoneName(Bone);
		if (Index == INDEX_NONE) { return; }
		const FCompactPoseBoneIndex Me = All.MakeCompactPoseIndex(FMeshPoseBoneIndex(Index));
		if (Me == INDEX_NONE) { return; }
		FTransform Parent = FTransform::Identity;
		for (FCompactPoseBoneIndex Up = All.GetParentBoneIndex(Me); Up != INDEX_NONE; Up = All.GetParentBoneIndex(Up)) { Parent = Parent * Pose[Up]; }
		Parent = Parent * GetComponentTransform();
		const FTransform Now = Pose[Me] * Parent;

		const FVector Out = -Now.GetUnitAxis(EAxis::Y);
		const float W = 2.f * PI * Hz;
		// flesh hangs another way when the body leans over
		const FVector Pull = (FVector(0, 0, -1) + Now.GetUnitAxis(EAxis::Z)) * 981.f / (W * W);
		if (!S.bStarted || Seconds > 0.25f || FVector::Dist(Now.GetLocation(), S.Seen[0]) > 100.f)
		{
			S.Seen[0] = S.Seen[1] = Now.GetLocation();
			S.At = Now.GetLocation() + Pull;
			S.Speed = FVector::ZeroVector;
			S.bStarted = true;
		}
		else if (Seconds > 0.f)
		{
			// legs and spine soften each footfall before it comes to the chest; the bones of an animation do not
			const float Soft = 1.f - FMath::Exp(-Seconds / 0.033f);
			const FVector From = S.Seen[1];
			S.Seen[0] += (Now.GetLocation() - S.Seen[0]) * Soft;
			S.Seen[1] += (S.Seen[0] - S.Seen[1]) * Soft;
			const FVector Goes = (S.Seen[1] - From) / Seconds;
			const int32 Steps = 1 + int32(W * 8.f * Seconds);
			const float Dt = Seconds / Steps;
			for (int32 k = 1; k <= Steps; ++k)
			{
				S.Speed += ((From + Goes * (k * Dt) + Pull - S.At) * W * W + (Goes - S.Speed) * 2.f * Calm * W) * Dt;
				S.At += S.Speed * Dt;
			}
		}
		// less into the body than out of it, and never past its end
		FVector Off = S.At - S.Seen[1];
		Off -= Out * 0.5 * FMath::Min(0.0, Off | Out);
		Off /= FMath::Sqrt(1.0 + Off.SizeSquared() / (Most * Most));
		Pose[Me].AddToTranslation(Parent.InverseTransformVector(Off));
	}

	void Blink(FBlendedCurve& Curve, float Seconds)
	{
		static const FName Lids[] = { "eyeBlinkLeft", "eyeBlinkRight" };
		bool bHas = false;
		Curve.Get(Lids[0], bHas);
		if (bHas) { return; }
		NextBlink -= Seconds;
		if (NextBlink < -0.24f) { NextBlink = Chance.FRandRange(1.8f, 5.5f); }
		// down in 80 ms, up in 160
		const float T = -NextBlink;
		const float Shut = T <= 0.f ? 0.f : T < 0.08f ? FMath::SmoothStep(0.f, 0.08f, T) : 1.f - FMath::SmoothStep(0.08f, 0.24f, T);
		for (const FName& Lid : Lids)
		{
			Curve.Set(Lid, Shut);
			Curve.SetFlags(Lid, UE::Anim::ECurveElementFlags::MorphTarget);
		}
	}

	FAnimNode_LinkedInputPose Given;
	FAnimNode_RigLogic Helpers;
	TArray<FName> Bones;
	TArray<FSwing> Swings;
	FRandomStream Chance;
	float Hz = 5.f, Calm = 0.3f, Most = 2.f, Passed = 0.f, NextBlink = 1.f;
};

FAnimInstanceProxy* UBloodMotion::CreateAnimInstanceProxy() { return new FBloodMotionProxy(this); }

void UBloodMotion::NativeUpdateAnimation(float Seconds)
{
	// hair starts to swing before she has taken a pose, and strands thrown about by that first jump never lie down again
	constexpr float Posed = 0.2f;
	const bool bNow = Lived < Posed && Lived + Seconds >= Posed;
	Lived += Seconds;
	if (!bNow || !GetSkelMeshComponent()) { return; }
	for (USceneComponent* On : GetSkelMeshComponent()->GetAttachChildren())
	{
		if (UGroomComponent* Hair = Cast<UGroomComponent>(On)) { Hair->ResetSimulation(); }
	}
}

bool UBloodMotionLibrary::SetUp(USkeletalMesh* Mesh, USkeletalMesh* With, const TArray<FName>& Bones, float Hz, float Calm, float Most)
{
	const UDNAAssetUserData* Has = With ? With->GetAssetUserData<UDNAAssetUserData>() : nullptr;
	if (!Mesh || !Has || !Has->DNAAsset) { return false; }
	if (Mesh == With)
	{
		// a file with a shape in it is read along other axes than those of a MetaHuman's skeleton
		Has->DNAAsset->RestoreLegacyUEMHCCompatibility();
		Has->DNAAsset->MarkPackageDirty();
#if WITH_EDITOR
		// animations made on somebody else keep their turns and leave her the length of her own bones
		USkeleton* Skeleton = Mesh->GetSkeleton();
		for (int32 i = 0; i < Skeleton->GetReferenceSkeleton().GetNum(); ++i)
		{
			const FName Bone = Skeleton->GetReferenceSkeleton().GetBoneName(i);
			Skeleton->SetBoneTranslationRetargetingMode(i, Bone == "pelvis" ? EBoneTranslationRetargetingMode::AnimationScaled
				: i == 0 || Bone.ToString().StartsWith("ik_") ? EBoneTranslationRetargetingMode::Animation : EBoneTranslationRetargetingMode::Skeleton);
		}
		Skeleton->MarkPackageDirty();
#endif
	}
	else
	{
		UDNAAssetUserData* Same = NewObject<UDNAAssetUserData>(Mesh);
		Same->DNAAsset = Has->DNAAsset;
		Mesh->RemoveUserDataOfClass(UDNAAssetUserData::StaticClass());
		Mesh->AddAssetUserData(Same);
	}
	UBloodMotionData* Data = NewObject<UBloodMotionData>(Mesh);
	Data->Bones = Bones;
	Data->Hz = Hz;
	Data->Calm = Calm;
	Data->Most = Most;
	Mesh->RemoveUserDataOfClass(UBloodMotionData::StaticClass());
	Mesh->AddAssetUserData(Data);
	Mesh->SetPostProcessAnimBlueprint(UBloodMotion::StaticClass());
	Mesh->MarkPackageDirty();
	return true;
}
