# M1.6a engine hardening

> Historical milestone. For current software debt dispositions see [M1 software acceptance](M1_SOFTWARE_ACCEPTANCE.md).

Combat validates state at public action boundaries without scanning histories; invalid legacy mutations and direct unconsumed core events are rejected. This is not a fully immutable Python object: valid direct mutations are still possible and unsupported for the scenario interface. TimedCombat owns isolated state and exposes detached snapshots; attackable_targets distinguishes legal attack targets from cadence readiness. Lifesteal eligibility is derived from the action, not a proc label. Deterministic conservation grid covers 300 mixed damage/shield/resistance cases; timing partition invariance checked. No game calibration or client evidence claimed. D09–D11 remain partial pending acceptance.
