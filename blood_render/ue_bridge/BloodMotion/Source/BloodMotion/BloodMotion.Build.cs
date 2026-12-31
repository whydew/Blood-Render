using UnrealBuildTool;

public class BloodMotion : ModuleRules
{
	public BloodMotion(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
		PublicDependencyModuleNames.AddRange(new[] { "Core", "CoreUObject", "Engine", "RigLogicModule", "HairStrandsCore" });
	}
}
