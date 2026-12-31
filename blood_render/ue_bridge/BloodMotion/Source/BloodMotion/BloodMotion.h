// Not Blood: it runs inside Unreal's animation, on every frame of a game.
//
// A post-process for the meshes of Blood Render. Whatever animation plays on them, it lets the helper joints follow as
// their DNA file says, swings the soft bones on the springs of `sway.blood`, and blinks when the animation has no blink.
#pragma once

#include "Animation/AnimInstance.h"
#include "Engine/AssetUserData.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "BloodMotion.generated.h"

class USkeletalMesh;

/** The springs of one mesh, `SoftSpring` in `sway.blood`. */
UCLASS(BlueprintType)
class BLOODMOTION_API UBloodMotionData : public UAssetUserData
{
	GENERATED_BODY()
public:
	/** Bones that swing. As the person stands, their Z points up and their Y into the body. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Soft body") TArray<FName> Bones;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Soft body", meta = (ToolTip = "How fast it swings, times a second")) float Hz = 5.f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Soft body", meta = (ToolTip = "How soon it calms; 1 is without swinging past")) float Calm = 0.3f;
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Soft body", meta = (ToolTip = "How far it can go, in centimetres")) float Most = 2.f;
};

UCLASS(Transient)
class BLOODMOTION_API UBloodMotion : public UAnimInstance
{
	GENERATED_BODY()
protected:
	virtual FAnimInstanceProxy* CreateAnimInstanceProxy() override;
	virtual void NativeUpdateAnimation(float Seconds) override;
private:
	float Lived = 0.f;
};

UCLASS()
class BLOODMOTION_API UBloodMotionLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()
public:
	/** Let Mesh move this way. It uses the DNA that With has; the two may be one. */
	UFUNCTION(BlueprintCallable, Category = "Blood Motion")
	static bool SetUp(USkeletalMesh* Mesh, USkeletalMesh* With, const TArray<FName>& Bones, float Hz, float Calm, float Most);
};
