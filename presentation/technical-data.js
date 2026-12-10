/* Generated from force-app/main/default. Re-generate when metadata changes.
 * Node script: presentation/generate-technical-data.js (optional developer utility)
 */
window.ATS_TECH = {
  "generatedAt": "2026-12-04T20:48:03.904Z",
  "source": "force-app/main/default",
  "stats": {
    "classes": 192,
    "productionClasses": 162,
    "testClasses": 30,
    "flows": 13,
    "lwcs": 10,
    "triggers": 8,
    "invocableClasses": 14,
    "auraClasses": 6,
    "runtimeEdges": 439
  },
  "classes": [
    {
      "name": "ActivationBatchJob",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Activation",
      "summary": "Asynchronous activation processing and scheduling.",
      "production": true,
      "dependsOn": [
        "ActivationService"
      ],
      "usedBy": [
        "ActivationService"
      ],
      "testedBy": [
        "ActivationServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "ActivationBssClient",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "ActivationContext",
        "BssProvisioningException",
        "BssProvisioningGateway",
        "BssProvisioningGatewayFactory",
        "BssProvisioningRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "ActivationProvisioner",
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Activation",
      "summary": "Data carrier for activation requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "ActivationException"
      ],
      "usedBy": [
        "ActivationBssClient",
        "ActivationProvisioner",
        "ActivationReader",
        "ActivationService",
        "ActivationWriter",
        "ServiceActivatedEventPublisher"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationContractWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Activation",
      "summary": "Owns the activation DML and state transitions.",
      "production": true,
      "dependsOn": [
        "ActivationService"
      ],
      "usedBy": [
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "Activation",
      "summary": "Typed failure for the activation path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "ActivationContext",
        "ActivationProvisioner",
        "ActivationReader",
        "ActivationService",
        "ActivationWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationPenaltyPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Activation",
      "summary": "Encapsulates the activation rules and decision thresholds.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "ActivationProvisioner",
        "EngagementPenaltyService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationPermissionSetTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Activation",
      "summary": "Apex regression suite covering the activation path.",
      "production": false,
      "dependsOn": [
        "ActivationService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ActivationService"
    },
    {
      "name": "ActivationProvisioner",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Activation",
      "summary": "Supporting class in the activation layer.",
      "production": true,
      "dependsOn": [
        "ActivationBssClient",
        "ActivationContext",
        "ActivationException",
        "ActivationPenaltyPolicy",
        "ActivationWriter"
      ],
      "usedBy": [
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationReader",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Activation",
      "summary": "Reads activation records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "ActivationContext",
        "ActivationException"
      ],
      "usedBy": [
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ActivationService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Activation",
      "summary": "Savepoint transaction around Asset, Subscription and Engagement, the BSS call, rollback and the post-commit activation event.",
      "production": true,
      "dependsOn": [
        "ActivationBatchJob",
        "ActivationBssClient",
        "ActivationContext",
        "ActivationContractWriter",
        "ActivationException",
        "ActivationProvisioner",
        "ActivationReader",
        "ActivationWriter",
        "BssProvisioningGateway",
        "ServiceActivatedEventPublisher"
      ],
      "usedBy": [
        "ActivationBatchJob",
        "ActivationContractWriter",
        "BssProvisioningException",
        "ServiceActivatedEventHandler",
        "ServiceActivatedEventPublisher",
        "SubscriptionWizardController"
      ],
      "testedBy": [
        "ActivationPermissionSetTest",
        "ActivationServiceTest",
        "SubscriptionWizardControllerTest"
      ],
      "entryPoints": [
        "Flow · Order_Activation_Validate"
      ]
    },
    {
      "name": "ActivationServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Activation",
      "summary": "Apex regression suite covering the activation path.",
      "production": false,
      "dependsOn": [
        "ActivationBatchJob",
        "ActivationService",
        "BssProvisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "SimulatedBssProvisioningGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ActivationService"
    },
    {
      "name": "ActivationWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Activation",
      "summary": "Owns the activation DML and state transitions.",
      "production": true,
      "dependsOn": [
        "ActivationContext",
        "ActivationException"
      ],
      "usedBy": [
        "ActivationProvisioner",
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "BssDeprovisioningGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssProvisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "CancellationBssClient",
        "SimulatedBssProvisioningGateway"
      ],
      "testedBy": [
        "CancellationFulfilmentServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssEquipmentSwapGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssEquipmentSwapRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "EquipmentSwapBssClient",
        "SimulatedBssEquipmentSwapGateway"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssEquipmentSwapRequest",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssEquipmentSwapGateway",
        "EquipmentSwapBssClient",
        "SimulatedBssEquipmentSwapGateway"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssPortabilityGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssPortabilityRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "PortabilityBssClient",
        "SimulatedBssPortabilityGateway"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssPortabilityRequest",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssPortabilityGateway",
        "PortabilityBssClient",
        "SimulatedBssPortabilityGateway"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssProvisioningException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "BSS boundary",
      "summary": "Typed failure for the bss boundary path.",
      "production": true,
      "dependsOn": [
        "ActivationService"
      ],
      "usedBy": [
        "ActivationBssClient"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "BssProvisioningGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssProvisioningRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "ActivationBssClient",
        "ActivationService",
        "BssDeprovisioningGateway",
        "BssProvisioningGatewayFactory",
        "RealBssProvisioningGateway",
        "SimulatedBssProvisioningGateway"
      ],
      "testedBy": [
        "ActivationServiceTest",
        "BssProvisioningGatewayFactoryTest",
        "SubscriptionWizardControllerTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssProvisioningGatewayFactory",
      "role": "factory",
      "roleLabel": "Factory",
      "domain": "BSS boundary",
      "summary": "Chooses RealBssProvisioningGateway or SimulatedBssProvisioningGateway from ATS_Feature_Flags__c.",
      "production": true,
      "dependsOn": [
        "BssProvisioningGateway",
        "RealBssProvisioningGateway",
        "SimulatedBssProvisioningGateway"
      ],
      "usedBy": [
        "ActivationBssClient"
      ],
      "testedBy": [
        "BssProvisioningGatewayFactoryTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssProvisioningGatewayFactoryTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "BSS boundary",
      "summary": "Apex regression suite covering the bss boundary path.",
      "production": false,
      "dependsOn": [
        "BssProvisioningGateway",
        "BssProvisioningGatewayFactory",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "ExternalApiService",
        "RealBssProvisioningGateway",
        "SimulatedBssProvisioningGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "BssProvisioningGatewayFactory"
    },
    {
      "name": "BssProvisioningRequest",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "ActivationBssClient",
        "BssDeprovisioningGateway",
        "BssProvisioningGateway",
        "BssSuspensionGateway",
        "CancellationBssClient",
        "RealBssProvisioningGateway",
        "SimulatedBssProvisioningGateway",
        "SuspensionBssClient"
      ],
      "testedBy": [
        "ActivationServiceTest",
        "BssProvisioningGatewayFactoryTest",
        "CancellationFulfilmentServiceTest",
        "SubscriptionWizardControllerTest",
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssProvisioningResponse",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "ActivationBssClient",
        "BssDeprovisioningGateway",
        "BssEquipmentSwapGateway",
        "BssPortabilityGateway",
        "BssProvisioningGateway",
        "BssSuspensionGateway",
        "CancellationBssClient",
        "CancellationFulfilmentItem",
        "CancellationFulfilmentService",
        "EquipmentSwapBssClient",
        "EquipmentSwapContext",
        "PortabilityBssClient",
        "PortabilityContext",
        "RealBssProvisioningGateway",
        "SimulatedBssEquipmentSwapGateway",
        "SimulatedBssPortabilityGateway",
        "SimulatedBssProvisioningGateway",
        "SuspensionBssClient",
        "SuspensionContext",
        "SuspensionFulfilment"
      ],
      "testedBy": [
        "ActivationServiceTest",
        "BssProvisioningGatewayFactoryTest",
        "CancellationFulfilmentServiceTest",
        "EquipmentSwapServiceTest",
        "PortabilityServiceTest",
        "SubscriptionWizardControllerTest",
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssReconciliationBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "BSS boundary",
      "summary": "Asynchronous bss boundary processing and scheduling.",
      "production": true,
      "dependsOn": [
        "BssReconciliationException",
        "BssStatusReconciliationGateway",
        "BssStatusReconciliationGatewayFactory",
        "BssStatusRequest",
        "BssStatusResponse",
        "IntegrationCorrelation",
        "IntegrationLogService"
      ],
      "usedBy": [
        "BssReconciliationScheduler"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssReconciliationException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "BSS boundary",
      "summary": "Typed failure for the bss boundary path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssReconciliationBatch"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "BssReconciliationScheduler",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "BSS boundary",
      "summary": "Asynchronous bss boundary processing and scheduling.",
      "production": true,
      "dependsOn": [
        "BssReconciliationBatch"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "BssReconciliationTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "BSS boundary",
      "summary": "Apex regression suite covering the bss boundary path.",
      "production": false,
      "dependsOn": [
        "BssReconciliationBatch",
        "BssStatusReconciliationGateway",
        "BssStatusReconciliationGatewayFactory",
        "BssStatusRequest",
        "BssStatusResponse",
        "ExternalApiService",
        "RealBssStatusReconciliationGateway",
        "SimulatedBssStatusReconciliationGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ExternalApiService"
    },
    {
      "name": "BssStatusReconciliationGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssStatusRequest",
        "BssStatusResponse"
      ],
      "usedBy": [
        "BssReconciliationBatch",
        "BssStatusReconciliationGatewayFactory",
        "RealBssStatusReconciliationGateway",
        "SimulatedBssStatusReconciliationGateway"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssStatusReconciliationGatewayFactory",
      "role": "factory",
      "roleLabel": "Factory",
      "domain": "BSS boundary",
      "summary": "Selects the live or simulated bss boundary implementation.",
      "production": true,
      "dependsOn": [
        "BssStatusReconciliationGateway",
        "RealBssStatusReconciliationGateway",
        "SimulatedBssStatusReconciliationGateway"
      ],
      "usedBy": [
        "BssReconciliationBatch"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssStatusRequest",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssReconciliationBatch",
        "BssStatusReconciliationGateway",
        "RealBssStatusReconciliationGateway",
        "SimulatedBssStatusReconciliationGateway"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssStatusResponse",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "BSS boundary",
      "summary": "Data carrier for bss boundary requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssReconciliationBatch",
        "BssStatusReconciliationGateway",
        "RealBssStatusReconciliationGateway",
        "SimulatedBssStatusReconciliationGateway"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "BssSuspensionGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssProvisioningRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "SimulatedBssProvisioningGateway",
        "SuspensionBssClient"
      ],
      "testedBy": [
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationApproval",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Cancellation",
      "summary": "Supporting class in the cancellation layer.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "CancellationRepository",
        "CancellationScheduler",
        "CancellationService",
        "CancellationValidator"
      ],
      "usedBy": [
        "CancellationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationApprovalService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Cancellation",
      "summary": "Approval boundary for cancellation requests that cross the configured threshold.",
      "production": true,
      "dependsOn": [
        "CancellationService"
      ],
      "usedBy": [],
      "testedBy": [
        "CancellationServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationBssClient",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "Cancellation",
      "summary": "Integration boundary for cancellation; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssDeprovisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "CancellationFulfilmentException",
        "CancellationFulfilmentItem",
        "CancellationFulfilmentPolicy",
        "SimulatedBssProvisioningGateway"
      ],
      "usedBy": [
        "CancellationFulfilmentService"
      ],
      "testedBy": [
        "CancellationFulfilmentServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Cancellation",
      "summary": "Asynchronous cancellation processing and scheduling.",
      "production": true,
      "dependsOn": [
        "CancellationFulfilmentService",
        "CancellationPolicy"
      ],
      "usedBy": [],
      "testedBy": [
        "CancellationFulfilmentServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "Cancellation",
      "summary": "Typed failure for the cancellation path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CancellationBssClient",
        "CancellationFulfilmentService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentItem",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Cancellation",
      "summary": "Data carrier for cancellation requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "CancellationBssClient",
        "CancellationFulfilmentLogger",
        "CancellationFulfilmentService",
        "CancellationFulfilmentWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentLogger",
      "role": "logger",
      "roleLabel": "Logger",
      "domain": "Cancellation",
      "summary": "Structured audit logger for cancellation.",
      "production": true,
      "dependsOn": [
        "CancellationFulfilmentItem",
        "CancellationFulfilmentPolicy"
      ],
      "usedBy": [
        "CancellationFulfilmentService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Cancellation",
      "summary": "Encapsulates the cancellation rules and decision thresholds.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CancellationBssClient",
        "CancellationFulfilmentLogger",
        "CancellationFulfilmentService",
        "CancellationFulfilmentWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Cancellation",
      "summary": "Reads cancellation records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "CancellationFulfilmentWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentResult",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Cancellation",
      "summary": "Data carrier for cancellation requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CancellationFulfilmentService"
      ],
      "testedBy": [
        "CancellationFulfilmentServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Cancellation",
      "summary": "Scheduled fulfilment path: BSS first, local status/Asset/Contract writes second, with rollback on gateway failure.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse",
        "CancellationBssClient",
        "CancellationFulfilmentException",
        "CancellationFulfilmentItem",
        "CancellationFulfilmentLogger",
        "CancellationFulfilmentPolicy",
        "CancellationFulfilmentResult",
        "CancellationFulfilmentValidator",
        "CancellationFulfilmentWriter"
      ],
      "usedBy": [
        "CancellationFulfilmentBatch"
      ],
      "testedBy": [
        "CancellationFulfilmentServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Cancellation",
      "summary": "Apex regression suite covering the cancellation path.",
      "production": false,
      "dependsOn": [
        "BssDeprovisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "CancellationBssClient",
        "CancellationFulfilmentBatch",
        "CancellationFulfilmentResult",
        "CancellationFulfilmentService",
        "SimulatedBssProvisioningGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "CancellationFulfilmentService"
    },
    {
      "name": "CancellationFulfilmentValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Cancellation",
      "summary": "Validates cancellation input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "CancellationFulfilmentService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationFulfilmentWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Cancellation",
      "summary": "Owns the cancellation DML and state transitions.",
      "production": true,
      "dependsOn": [
        "CancellationFulfilmentItem",
        "CancellationFulfilmentPolicy",
        "CancellationFulfilmentRepository",
        "CancellationPolicy",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "CancellationFulfilmentService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Cancellation",
      "summary": "Normalises cancellation input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "CancellationRepository",
        "CancellationScheduler",
        "CancellationService",
        "CancellationValidator",
        "LifecycleRequestService"
      ],
      "usedBy": [
        "CancellationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Cancellation",
      "summary": "Restricted cancellation reason codes and the minimum notice date calculation.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CancellationApproval",
        "CancellationFulfilmentBatch",
        "CancellationFulfilmentValidator",
        "CancellationFulfilmentWriter",
        "CancellationIntake",
        "CancellationRepository",
        "CancellationScheduler",
        "CancellationValidator",
        "LifecycleRequestBuilder",
        "LifecycleRequestValidator"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Cancellation",
      "summary": "Reads cancellation records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy"
      ],
      "usedBy": [
        "CancellationApproval",
        "CancellationIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationScheduler",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Cancellation",
      "summary": "Asynchronous cancellation processing and scheduling.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "CancellationService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "CancellationApproval",
        "CancellationIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CancellationService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Cancellation",
      "summary": "Intake orchestration for cancellation requests: reason, 30-day notice, penalty context and linked Case.",
      "production": true,
      "dependsOn": [
        "CancellationApproval",
        "CancellationIntake"
      ],
      "usedBy": [
        "CancellationApproval",
        "CancellationApprovalService",
        "CancellationIntake",
        "CancellationScheduler",
        "CancellationValidator"
      ],
      "testedBy": [
        "CancellationServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CancellationServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Cancellation",
      "summary": "Apex regression suite covering the cancellation path.",
      "production": false,
      "dependsOn": [
        "CancellationApprovalService",
        "CancellationService",
        "LifecycleRequestService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "CancellationService"
    },
    {
      "name": "CancellationValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Cancellation",
      "summary": "Validates cancellation input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "CancellationService",
        "LifecycleRequestService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "CancellationApproval",
        "CancellationIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CatalogEligibilityFilter",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Catalogue & pricing",
      "summary": "Supporting class in the catalogue & pricing layer.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService"
      ],
      "usedBy": [
        "CatalogQueryService"
      ],
      "testedBy": [
        "CatalogQueryServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CatalogQueryRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Catalogue & pricing",
      "summary": "Reads catalogue & pricing records behind the service boundary.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CatalogQueryService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "CatalogQueryService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Catalogue & pricing",
      "summary": "The only catalogue and pricing read path. Validates the request, filters by eligibility and delegates price arithmetic to PricingService.",
      "production": true,
      "dependsOn": [
        "CatalogEligibilityFilter",
        "CatalogQueryRepository",
        "PricingScope",
        "PricingService",
        "PublicCatalogRepository"
      ],
      "usedBy": [
        "CatalogEligibilityFilter",
        "EquipmentSwapApproval",
        "EquipmentSwapContext",
        "EquipmentSwapIntake",
        "EquipmentSwapRepository",
        "EquipmentSwapValidator",
        "OfferCatalog",
        "OfferQuoteText",
        "PlanChangeValidator",
        "PortalCatalogPricingService",
        "PublicServiceRequestService",
        "RenewalValidator",
        "SubscriptionWizardController"
      ],
      "testedBy": [
        "CatalogQueryServiceTest"
      ],
      "entryPoints": [
        "LWC · subscriptionWizard"
      ]
    },
    {
      "name": "CatalogQueryServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Catalogue & pricing",
      "summary": "Apex regression suite covering the catalogue & pricing path.",
      "production": false,
      "dependsOn": [
        "CatalogEligibilityFilter",
        "CatalogQueryService",
        "PricingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "CatalogQueryService"
    },
    {
      "name": "CdcReportingService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Integration & audit",
      "summary": "Change-data-capture scaffold for reporting; gated and currently not live.",
      "production": true,
      "dependsOn": [
        "IntegrationLogService"
      ],
      "usedBy": [],
      "testedBy": [
        "CdcReportingServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "CdcReportingServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Integration & audit",
      "summary": "Apex regression suite covering the integration & audit path.",
      "production": false,
      "dependsOn": [
        "CdcReportingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "CdcReportingService"
    },
    {
      "name": "ConfigurationRuleEvaluator",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Catalogue & pricing",
      "summary": "Evaluates Config_Rule__mdt blocking and adjustment rules.",
      "production": true,
      "dependsOn": [
        "PricingContext",
        "PricingScope",
        "PricingService"
      ],
      "usedBy": [
        "PricingService"
      ],
      "testedBy": [
        "ConfigurationRuleEvaluatorTest"
      ],
      "entryPoints": []
    },
    {
      "name": "ConfigurationRuleEvaluatorTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Catalogue & pricing",
      "summary": "Apex regression suite covering the catalogue & pricing path.",
      "production": false,
      "dependsOn": [
        "ConfigurationRuleEvaluator",
        "PricingContext",
        "PricingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ConfigurationRuleEvaluator"
    },
    {
      "name": "E8IntegrationSmoke",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Integration & audit",
      "summary": "Smoke harness for the integration boundary.",
      "production": true,
      "dependsOn": [
        "ExternalApiException",
        "ExternalApiService"
      ],
      "usedBy": [],
      "testedBy": [
        "E8IntegrationSmokeTest"
      ],
      "entryPoints": []
    },
    {
      "name": "E8IntegrationSmokeTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Integration & audit",
      "summary": "Apex regression suite covering the integration & audit path.",
      "production": false,
      "dependsOn": [
        "E8IntegrationSmoke"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "E8IntegrationSmoke"
    },
    {
      "name": "EngagementPenaltyService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Penalty & policy",
      "summary": "Resolves the penalty matrix from metadata and snapshots the applicable rate and cap.",
      "production": true,
      "dependsOn": [
        "ActivationPenaltyPolicy"
      ],
      "usedBy": [
        "LifecycleRequestBuilder"
      ],
      "testedBy": [
        "EngagementPenaltyServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "EngagementPenaltyServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Penalty & policy",
      "summary": "Apex regression suite covering the penalty & policy path.",
      "production": false,
      "dependsOn": [
        "EngagementPenaltyService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "EngagementPenaltyService"
    },
    {
      "name": "EquipmentSwapApproval",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Equipment swap",
      "summary": "Supporting class in the equipment swap layer.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "EquipmentSwapContext",
        "EquipmentSwapFulfilment",
        "EquipmentSwapPolicy",
        "EquipmentSwapRepository",
        "EquipmentSwapService",
        "EquipmentSwapValidator"
      ],
      "usedBy": [
        "EquipmentSwapService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapApprovalService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Equipment swap",
      "summary": "Approval boundary for equipment swaps; applies the approved asset replacement.",
      "production": true,
      "dependsOn": [
        "EquipmentSwapService"
      ],
      "usedBy": [],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": [
        "Flow · Equipment_Swap_Approval"
      ]
    },
    {
      "name": "EquipmentSwapBssClient",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "Equipment swap",
      "summary": "Integration boundary for equipment swap; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssEquipmentSwapGateway",
        "BssEquipmentSwapRequest",
        "BssProvisioningResponse",
        "EquipmentSwapContext",
        "EquipmentSwapException",
        "EquipmentSwapPolicy",
        "SimulatedBssEquipmentSwapGateway"
      ],
      "usedBy": [
        "EquipmentSwapFulfilment"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Equipment swap",
      "summary": "Data carrier for equipment swap requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse",
        "CatalogQueryService",
        "EquipmentSwapService"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapBssClient",
        "EquipmentSwapFulfilment",
        "EquipmentSwapIntake",
        "EquipmentSwapLogger",
        "EquipmentSwapRepository",
        "EquipmentSwapService",
        "EquipmentSwapValidator",
        "EquipmentSwapWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "Equipment swap",
      "summary": "Typed failure for the equipment swap path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "EquipmentSwapBssClient",
        "EquipmentSwapWriter"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapFulfilment",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Equipment swap",
      "summary": "Supporting class in the equipment swap layer.",
      "production": true,
      "dependsOn": [
        "EquipmentSwapBssClient",
        "EquipmentSwapContext",
        "EquipmentSwapLogger",
        "EquipmentSwapPolicy",
        "EquipmentSwapWriter"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Equipment swap",
      "summary": "Normalises equipment swap input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "EquipmentSwapContext",
        "EquipmentSwapFulfilment",
        "EquipmentSwapPolicy",
        "EquipmentSwapRepository",
        "EquipmentSwapService",
        "EquipmentSwapValidator",
        "EquipmentSwapWriter",
        "LifecycleRequestService"
      ],
      "usedBy": [
        "EquipmentSwapService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapLogger",
      "role": "logger",
      "roleLabel": "Logger",
      "domain": "Equipment swap",
      "summary": "Structured audit logger for equipment swap.",
      "production": true,
      "dependsOn": [
        "EquipmentSwapContext",
        "EquipmentSwapPolicy"
      ],
      "usedBy": [
        "EquipmentSwapFulfilment"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Equipment swap",
      "summary": "Encapsulates the equipment swap rules and decision thresholds.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapBssClient",
        "EquipmentSwapFulfilment",
        "EquipmentSwapIntake",
        "EquipmentSwapLogger",
        "EquipmentSwapRepository",
        "EquipmentSwapService",
        "EquipmentSwapValidator",
        "EquipmentSwapWriter"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Equipment swap",
      "summary": "Reads equipment swap records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "EquipmentSwapContext",
        "EquipmentSwapPolicy"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Equipment swap",
      "summary": "Equipment swap intake with same-family/tier policy, serial checks and duplicate guard.",
      "production": true,
      "dependsOn": [
        "EquipmentSwapApproval",
        "EquipmentSwapContext",
        "EquipmentSwapIntake",
        "EquipmentSwapPolicy"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapApprovalService",
        "EquipmentSwapContext",
        "EquipmentSwapIntake",
        "EquipmentSwapValidator"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": [
        "Flow · Equipment_Swap"
      ]
    },
    {
      "name": "EquipmentSwapServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Equipment swap",
      "summary": "Apex regression suite covering the equipment swap path.",
      "production": false,
      "dependsOn": [
        "BssEquipmentSwapGateway",
        "BssEquipmentSwapRequest",
        "BssProvisioningResponse",
        "EquipmentSwapApprovalService",
        "EquipmentSwapBssClient",
        "EquipmentSwapException",
        "EquipmentSwapPolicy",
        "EquipmentSwapService",
        "SimulatedBssEquipmentSwapGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "EquipmentSwapService"
    },
    {
      "name": "EquipmentSwapValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Equipment swap",
      "summary": "Validates equipment swap input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "EquipmentSwapContext",
        "EquipmentSwapPolicy",
        "EquipmentSwapService",
        "LifecycleRequestPolicy",
        "LifecycleRequestService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "EquipmentSwapApproval",
        "EquipmentSwapIntake",
        "EquipmentSwapWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "EquipmentSwapWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Equipment swap",
      "summary": "Owns the equipment swap DML and state transitions.",
      "production": true,
      "dependsOn": [
        "EquipmentSwapContext",
        "EquipmentSwapException",
        "EquipmentSwapPolicy",
        "EquipmentSwapValidator"
      ],
      "usedBy": [
        "EquipmentSwapFulfilment",
        "EquipmentSwapIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ExternalApiCall",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Integration & audit",
      "summary": "Data carrier for integration & audit requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "ExternalApiConfigLoader",
        "ExternalApiException",
        "ExternalApiLogWriter",
        "ExternalApiRequestBuilder",
        "ExternalApiService",
        "ExternalApiValidator"
      ],
      "usedBy": [
        "ExternalApiLogWriter",
        "ExternalApiService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ExternalApiConfigLoader",
      "role": "configuration",
      "roleLabel": "Configuration",
      "domain": "Integration & audit",
      "summary": "Loads and exposes integration & audit configuration.",
      "production": true,
      "dependsOn": [
        "ExternalApiException",
        "ExternalApiService"
      ],
      "usedBy": [
        "ExternalApiCall"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ExternalApiException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "Integration & audit",
      "summary": "Typed failure for the integration & audit path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "E8IntegrationSmoke",
        "ExternalApiCall",
        "ExternalApiConfigLoader",
        "ExternalApiValidator",
        "ProductImageSyncBatch"
      ],
      "testedBy": [
        "ExternalApiServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "ExternalApiLogWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Integration & audit",
      "summary": "Owns the integration & audit DML and state transitions.",
      "production": true,
      "dependsOn": [
        "ExternalApiCall",
        "ExternalApiService",
        "IntegrationLogService"
      ],
      "usedBy": [
        "ExternalApiCall"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ExternalApiRequestBuilder",
      "role": "builder",
      "roleLabel": "Builder",
      "domain": "Integration & audit",
      "summary": "Builds the integration & audit records and server-side snapshots.",
      "production": true,
      "dependsOn": [
        "ExternalApiService"
      ],
      "usedBy": [
        "ExternalApiCall"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ExternalApiService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Integration & audit",
      "summary": "Integration facade for metadata-driven endpoints and Named Credentials. No secret is stored in Apex.",
      "production": true,
      "dependsOn": [
        "ExternalApiCall"
      ],
      "usedBy": [
        "E8IntegrationSmoke",
        "ExternalApiCall",
        "ExternalApiConfigLoader",
        "ExternalApiLogWriter",
        "ExternalApiRequestBuilder",
        "ExternalApiValidator",
        "ProductImageSyncBatch",
        "RealBssProvisioningGateway",
        "RealBssStatusReconciliationGateway"
      ],
      "testedBy": [
        "BssProvisioningGatewayFactoryTest",
        "BssReconciliationTest",
        "ExternalApiServiceTest",
        "ProductImageSyncTest"
      ],
      "entryPoints": []
    },
    {
      "name": "ExternalApiServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Integration & audit",
      "summary": "Apex regression suite covering the integration & audit path.",
      "production": false,
      "dependsOn": [
        "ExternalApiException",
        "ExternalApiService",
        "IntegrationCorrelation"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ExternalApiService"
    },
    {
      "name": "ExternalApiValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Integration & audit",
      "summary": "Validates integration & audit input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "ExternalApiException",
        "ExternalApiService",
        "IntegrationCorrelation"
      ],
      "usedBy": [
        "ExternalApiCall"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "IntegrationCorrelation",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Integration & audit",
      "summary": "Supporting class in the integration & audit layer.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "BssReconciliationBatch",
        "ExternalApiValidator",
        "IntegrationLogService",
        "ServiceActivatedEventPublisher"
      ],
      "testedBy": [
        "ExternalApiServiceTest",
        "IntegrationLogServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "IntegrationLogCleanupBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Integration & audit",
      "summary": "Asynchronous integration & audit processing and scheduling.",
      "production": true,
      "dependsOn": [],
      "usedBy": [],
      "testedBy": [
        "IntegrationLogCleanupBatchTest"
      ],
      "entryPoints": []
    },
    {
      "name": "IntegrationLogCleanupBatchTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Integration & audit",
      "summary": "Apex regression suite covering the integration & audit path.",
      "production": false,
      "dependsOn": [
        "IntegrationLogCleanupBatch"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "IntegrationLogCleanupBatch"
    },
    {
      "name": "IntegrationLogEventHandler",
      "role": "handler",
      "roleLabel": "Handler",
      "domain": "Integration & audit",
      "summary": "Trigger or platform-event handler for integration & audit.",
      "production": true,
      "dependsOn": [
        "IntegrationLogService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "IntegrationLogService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Integration & audit",
      "summary": "Writes structured audit rows and publishes Integration_Log_Event__e with PublishImmediately.",
      "production": true,
      "dependsOn": [
        "IntegrationCorrelation"
      ],
      "usedBy": [
        "BssReconciliationBatch",
        "CdcReportingService",
        "ExternalApiLogWriter",
        "IntegrationLogEventHandler",
        "ProductImageSyncBatch",
        "ServiceActivatedEventHandler"
      ],
      "testedBy": [
        "IntegrationLogServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "IntegrationLogServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Integration & audit",
      "summary": "Apex regression suite covering the integration & audit path.",
      "production": false,
      "dependsOn": [
        "IntegrationCorrelation",
        "IntegrationLogService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "IntegrationLogService"
    },
    {
      "name": "LifecycleRequestBuilder",
      "role": "builder",
      "roleLabel": "Builder",
      "domain": "Lifecycle intake",
      "summary": "Assembles the request and linked Case, persists the server quote snapshot and applies the status guardrail.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "EngagementPenaltyService",
        "LifecycleRequestItem",
        "LifecycleRequestPolicy",
        "LifecycleRequestService",
        "PricingBatchRepository",
        "PricingScope",
        "PricingService"
      ],
      "usedBy": [
        "LifecycleRequestIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Lifecycle intake",
      "summary": "Normalises request input, runs validation, builds the Customer_Request__c and Case, then writes the batch.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestBuilder",
        "LifecycleRequestItem",
        "LifecycleRequestPolicy",
        "LifecycleRequestRepository",
        "LifecycleRequestService",
        "LifecycleRequestValidator",
        "LifecycleRequestWriter"
      ],
      "usedBy": [
        "LifecycleRequestService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestItem",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Lifecycle intake",
      "summary": "Data carrier for lifecycle intake requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService"
      ],
      "usedBy": [
        "LifecycleRequestBuilder",
        "LifecycleRequestIntake",
        "LifecycleRequestWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Lifecycle intake",
      "summary": "Approval threshold and lifecycle policy decisions shared by the request facade.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "EquipmentSwapPolicy",
        "EquipmentSwapValidator",
        "LifecycleRequestBuilder",
        "LifecycleRequestIntake",
        "LifecycleRequestService",
        "LifecycleRequestValidator",
        "PortabilityPolicy",
        "PortabilityValidator",
        "RenewalPolicy",
        "RenewalValidator",
        "SuspensionPolicy",
        "SuspensionValidator"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Lifecycle intake",
      "summary": "Reads lifecycle intake records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService"
      ],
      "usedBy": [
        "LifecycleRequestIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Lifecycle intake",
      "summary": "The single lifecycle request facade. Invocable from Flow, derives identity, validates, prices and returns request output.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestIntake",
        "LifecycleRequestPolicy"
      ],
      "usedBy": [
        "CancellationIntake",
        "CancellationValidator",
        "EquipmentSwapIntake",
        "EquipmentSwapValidator",
        "LifecycleRequestBuilder",
        "LifecycleRequestIntake",
        "LifecycleRequestItem",
        "LifecycleRequestRepository",
        "LifecycleRequestValidator",
        "PlanChangeIntake",
        "PlanChangeValidator",
        "PortabilityIntake",
        "PortabilityValidator",
        "RenewalIntake",
        "RenewalValidator",
        "SuspensionIntake",
        "SuspensionValidator"
      ],
      "testedBy": [
        "CancellationServiceTest",
        "LifecycleRequestServiceTest",
        "PlanChangeServiceTest",
        "RenewalServiceTest"
      ],
      "entryPoints": [
        "Flow · Customer_Request_Intake",
        "Flow · Portal_Request_Intake"
      ]
    },
    {
      "name": "LifecycleRequestServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Lifecycle intake",
      "summary": "Apex regression suite covering the lifecycle intake path.",
      "production": false,
      "dependsOn": [
        "LifecycleRequestService",
        "PricingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "LifecycleRequestService"
    },
    {
      "name": "LifecycleRequestValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Lifecycle intake",
      "summary": "Rejects malformed request types, missing lines, invalid cancellation values and short notice before any DML.",
      "production": true,
      "dependsOn": [
        "CancellationPolicy",
        "LifecycleRequestPolicy",
        "LifecycleRequestService"
      ],
      "usedBy": [
        "LifecycleRequestIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "LifecycleRequestWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Lifecycle intake",
      "summary": "Owns the insert of Customer_Request__c records and the post-insert request-number lookup.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestItem"
      ],
      "usedBy": [
        "LifecycleRequestIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferBuilderService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Catalogue & pricing",
      "summary": "Builds the priced offer and quote. Flow may pass inputs, but the server owns every amount.",
      "production": true,
      "dependsOn": [
        "OfferCatalog",
        "OfferContext",
        "OfferQuoteWriter",
        "SubscriptionWizardController"
      ],
      "usedBy": [
        "OfferCatalog",
        "OfferContext",
        "OfferQuotePricing",
        "OfferQuoteResult",
        "OfferQuoteWriter",
        "SubscriptionWizardController"
      ],
      "testedBy": [
        "OfferBuilderServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "OfferBuilderServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Catalogue & pricing",
      "summary": "Apex regression suite covering the catalogue & pricing path.",
      "production": false,
      "dependsOn": [
        "OfferBuilderService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "OfferBuilderService"
    },
    {
      "name": "OfferCatalog",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "OfferBuilderService",
        "OfferContext",
        "PricingScope",
        "PricingService"
      ],
      "usedBy": [
        "OfferBuilderService",
        "OfferQuotePricing",
        "OfferQuoteWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "OfferBuilderService",
        "PricingScope"
      ],
      "usedBy": [
        "OfferBuilderService",
        "OfferCatalog",
        "OfferQuotePricing",
        "OfferQuoteWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferQuotePricing",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Catalogue & pricing",
      "summary": "Supporting class in the catalogue & pricing layer.",
      "production": true,
      "dependsOn": [
        "OfferBuilderService",
        "OfferCatalog",
        "OfferContext",
        "PricingService"
      ],
      "usedBy": [
        "OfferQuoteWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferQuoteResult",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "OfferBuilderService",
        "PricingService"
      ],
      "usedBy": [
        "OfferQuoteWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferQuoteText",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "PricingService"
      ],
      "usedBy": [
        "OfferQuoteWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "OfferQuoteWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Catalogue & pricing",
      "summary": "Owns the catalogue & pricing DML and state transitions.",
      "production": true,
      "dependsOn": [
        "OfferBuilderService",
        "OfferCatalog",
        "OfferContext",
        "OfferQuotePricing",
        "OfferQuoteResult",
        "OfferQuoteText",
        "PricingService"
      ],
      "usedBy": [
        "OfferBuilderService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeAmender",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Plan change",
      "summary": "Owns the plan change DML and state transitions.",
      "production": true,
      "dependsOn": [
        "PlanChangePolicy",
        "PlanChangeService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "PlanChangeApproval",
        "PlanChangeIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeApproval",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Plan change",
      "summary": "Applies an approved plan change using the stored quote with a legacy fee-breakdown fallback.",
      "production": true,
      "dependsOn": [
        "PlanChangeAmender",
        "PlanChangePolicy",
        "PlanChangeRepository",
        "PlanChangeService",
        "PlanChangeValidator"
      ],
      "usedBy": [
        "PlanChangeService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeApprovalService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Plan change",
      "summary": "Approval boundary for plan changes; delegates to PlanChangeApproval when applied.",
      "production": true,
      "dependsOn": [
        "PlanChangeService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Plan change",
      "summary": "Data carrier for plan change requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "PlanChangeService",
        "PricingService"
      ],
      "usedBy": [
        "PlanChangeIntake",
        "PlanChangeValidator"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Plan change",
      "summary": "Normalises plan change input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService",
        "PlanChangeAmender",
        "PlanChangeContext",
        "PlanChangePolicy",
        "PlanChangeRepository",
        "PlanChangeService",
        "PlanChangeValidator"
      ],
      "usedBy": [
        "PlanChangeService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangePolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Plan change",
      "summary": "Encapsulates the plan change rules and decision thresholds.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "PlanChangeAmender",
        "PlanChangeApproval",
        "PlanChangeIntake",
        "PlanChangeRepository",
        "PlanChangeValidator",
        "RenewalPolicy"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Plan change",
      "summary": "Reads plan change records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "PlanChangePolicy"
      ],
      "usedBy": [
        "PlanChangeApproval",
        "PlanChangeIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PlanChangeService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Plan change",
      "summary": "Plan-change intake: current line context, target plan, server quote and approval routing.",
      "production": true,
      "dependsOn": [
        "PlanChangeApproval",
        "PlanChangeIntake"
      ],
      "usedBy": [
        "PlanChangeAmender",
        "PlanChangeApproval",
        "PlanChangeApprovalService",
        "PlanChangeContext",
        "PlanChangeIntake",
        "PlanChangeValidator"
      ],
      "testedBy": [
        "PlanChangeServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "PlanChangeServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Plan change",
      "summary": "Apex regression suite covering the plan change path.",
      "production": false,
      "dependsOn": [
        "LifecycleRequestService",
        "PlanChangeService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "PlanChangeService"
    },
    {
      "name": "PlanChangeValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Plan change",
      "summary": "Validates plan change input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "LifecycleRequestService",
        "PlanChangeContext",
        "PlanChangePolicy",
        "PlanChangeService",
        "PricingService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "PlanChangeApproval",
        "PlanChangeIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityBssClient",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "Portability",
      "summary": "Integration boundary for portability; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssPortabilityGateway",
        "BssPortabilityRequest",
        "BssProvisioningResponse",
        "PortabilityContext",
        "PortabilityException",
        "PortabilityPolicy",
        "SimulatedBssPortabilityGateway"
      ],
      "usedBy": [
        "PortabilityFulfilment",
        "PortabilityIntake"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "PortabilityConfirmation",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Portability",
      "summary": "Supporting class in the portability layer.",
      "production": true,
      "dependsOn": [
        "PortabilityContext",
        "PortabilityFulfilment",
        "PortabilityPolicy",
        "PortabilityRepository",
        "PortabilityService",
        "PortabilityValidator"
      ],
      "usedBy": [
        "PortabilityService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityConfirmationService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Portability",
      "summary": "Second portability phase: confirms the port and updates MSISDN records with rollback.",
      "production": true,
      "dependsOn": [
        "PortabilityService"
      ],
      "usedBy": [],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": [
        "Flow · Portability_Confirmation"
      ]
    },
    {
      "name": "PortabilityContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Portability",
      "summary": "Data carrier for portability requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse",
        "PortabilityService"
      ],
      "usedBy": [
        "PortabilityBssClient",
        "PortabilityConfirmation",
        "PortabilityFulfilment",
        "PortabilityIntake",
        "PortabilityLogger",
        "PortabilityWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityException",
      "role": "exception",
      "roleLabel": "Exception",
      "domain": "Portability",
      "summary": "Typed failure for the portability path.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "PortabilityBssClient",
        "PortabilityFulfilment",
        "PortabilityIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityFulfilment",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Portability",
      "summary": "Supporting class in the portability layer.",
      "production": true,
      "dependsOn": [
        "PortabilityBssClient",
        "PortabilityContext",
        "PortabilityException",
        "PortabilityLogger",
        "PortabilityPolicy",
        "PortabilityWriter"
      ],
      "usedBy": [
        "PortabilityConfirmation"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Portability",
      "summary": "Normalises portability input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService",
        "PortabilityBssClient",
        "PortabilityContext",
        "PortabilityException",
        "PortabilityLogger",
        "PortabilityPolicy",
        "PortabilityRepository",
        "PortabilityService",
        "PortabilityValidator",
        "PortabilityWriter"
      ],
      "usedBy": [
        "PortabilityService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityLogger",
      "role": "logger",
      "roleLabel": "Logger",
      "domain": "Portability",
      "summary": "Structured audit logger for portability.",
      "production": true,
      "dependsOn": [
        "PortabilityContext",
        "PortabilityPolicy"
      ],
      "usedBy": [
        "PortabilityFulfilment",
        "PortabilityIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Portability",
      "summary": "Encapsulates the portability rules and decision thresholds.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy"
      ],
      "usedBy": [
        "PortabilityBssClient",
        "PortabilityConfirmation",
        "PortabilityFulfilment",
        "PortabilityIntake",
        "PortabilityLogger",
        "PortabilityRepository",
        "PortabilityService",
        "PortabilityValidator",
        "PortabilityWriter"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "PortabilityRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Portability",
      "summary": "Reads portability records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "PortabilityPolicy"
      ],
      "usedBy": [
        "PortabilityConfirmation",
        "PortabilityIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Portability",
      "summary": "Two-phase number portability intake and confirmation with a dedicated simulated gateway.",
      "production": true,
      "dependsOn": [
        "PortabilityConfirmation",
        "PortabilityIntake",
        "PortabilityPolicy"
      ],
      "usedBy": [
        "PortabilityConfirmation",
        "PortabilityConfirmationService",
        "PortabilityContext",
        "PortabilityIntake",
        "PortabilityValidator"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": [
        "Flow · Portability_Request"
      ]
    },
    {
      "name": "PortabilityServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Portability",
      "summary": "Apex regression suite covering the portability path.",
      "production": false,
      "dependsOn": [
        "BssPortabilityGateway",
        "BssPortabilityRequest",
        "BssProvisioningResponse",
        "PortabilityBssClient",
        "PortabilityConfirmationService",
        "PortabilityPolicy",
        "PortabilityService",
        "SimulatedBssPortabilityGateway"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "PortabilityService"
    },
    {
      "name": "PortabilityValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Portability",
      "summary": "Validates portability input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy",
        "LifecycleRequestService",
        "PortabilityPolicy",
        "PortabilityService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "PortabilityConfirmation",
        "PortabilityIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortabilityWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Portability",
      "summary": "Owns the portability DML and state transitions.",
      "production": true,
      "dependsOn": [
        "PortabilityContext",
        "PortabilityPolicy"
      ],
      "usedBy": [
        "PortabilityFulfilment",
        "PortabilityIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PortalCatalogPricingService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Portal & experience",
      "summary": "Read-only portal facade: resolves the signed-in Contact, scopes the eligible catalogue and returns PricingService totals.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "PricingScope",
        "PricingService"
      ],
      "usedBy": [],
      "testedBy": [
        "PortalCatalogPricingServiceTest"
      ],
      "entryPoints": [
        "LWC · portalRequestForm"
      ]
    },
    {
      "name": "PortalCatalogPricingServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Portal & experience",
      "summary": "Apex regression suite covering the portal & experience path.",
      "production": false,
      "dependsOn": [
        "PortalCatalogPricingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "PortalCatalogPricingService"
    },
    {
      "name": "PricingBatchRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Catalogue & pricing",
      "summary": "Reads catalogue & pricing records behind the service boundary.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "LifecycleRequestBuilder",
        "PricingService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PricingContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "PricingScope"
      ],
      "usedBy": [
        "ConfigurationRuleEvaluator",
        "PricingRuleEvaluator",
        "PricingService"
      ],
      "testedBy": [
        "ConfigurationRuleEvaluatorTest"
      ],
      "entryPoints": []
    },
    {
      "name": "PricingRuleEvaluator",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Catalogue & pricing",
      "summary": "Evaluates Pricing_Rule__mdt discounts and commitment adjustments.",
      "production": true,
      "dependsOn": [
        "PricingContext",
        "PricingScope",
        "PricingService"
      ],
      "usedBy": [
        "PricingService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PricingScope",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Catalogue & pricing",
      "summary": "Data carrier for catalogue & pricing requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "CatalogQueryService",
        "ConfigurationRuleEvaluator",
        "LifecycleRequestBuilder",
        "OfferCatalog",
        "OfferContext",
        "PortalCatalogPricingService",
        "PricingContext",
        "PricingRuleEvaluator"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PricingService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Catalogue & pricing",
      "summary": "Deterministic price engine: list price, commitments, bundles and configuration rules. Returns a PriceBreakdown with applied and blocking rules.",
      "production": true,
      "dependsOn": [
        "ConfigurationRuleEvaluator",
        "PricingBatchRepository",
        "PricingContext",
        "PricingRuleEvaluator"
      ],
      "usedBy": [
        "CatalogQueryService",
        "ConfigurationRuleEvaluator",
        "LifecycleRequestBuilder",
        "OfferCatalog",
        "OfferQuotePricing",
        "OfferQuoteResult",
        "OfferQuoteText",
        "OfferQuoteWriter",
        "PlanChangeContext",
        "PlanChangeValidator",
        "PortalCatalogPricingService",
        "PricingRuleEvaluator",
        "PublicCatalogRepository",
        "RenewalContext"
      ],
      "testedBy": [
        "CatalogQueryServiceTest",
        "ConfigurationRuleEvaluatorTest",
        "LifecycleRequestServiceTest",
        "PricingServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "PricingServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Catalogue & pricing",
      "summary": "Apex regression suite covering the catalogue & pricing path.",
      "production": false,
      "dependsOn": [
        "PricingService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "PricingService"
    },
    {
      "name": "ProductImageSyncBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Platform & data",
      "summary": "Asynchronous platform & data processing and scheduling.",
      "production": true,
      "dependsOn": [
        "ExternalApiException",
        "ExternalApiService",
        "IntegrationLogService"
      ],
      "usedBy": [
        "ProductImageSyncScheduler"
      ],
      "testedBy": [
        "ProductImageSyncTest"
      ],
      "entryPoints": []
    },
    {
      "name": "ProductImageSyncScheduler",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Platform & data",
      "summary": "Asynchronous platform & data processing and scheduling.",
      "production": true,
      "dependsOn": [
        "ProductImageSyncBatch"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ProductImageSyncTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Platform & data",
      "summary": "Apex regression suite covering the platform & data path.",
      "production": false,
      "dependsOn": [
        "ExternalApiService",
        "ProductImageSyncBatch"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "ExternalApiService"
    },
    {
      "name": "PublicCatalogRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Acquisition & public intake",
      "summary": "System-mode read of public products and active pricebook entries. It is scoped and never exposes internal config rules.",
      "production": true,
      "dependsOn": [
        "PricingService"
      ],
      "usedBy": [
        "CatalogQueryService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "PublicServiceRequestService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Acquisition & public intake",
      "summary": "Guest Start Service facade: resolves plans/prices from the catalogue and creates a Lead in the New Service Requests queue.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService"
      ],
      "usedBy": [],
      "testedBy": [
        "PublicServiceRequestServiceTest"
      ],
      "entryPoints": [
        "LWC · portalStartService"
      ]
    },
    {
      "name": "PublicServiceRequestServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Acquisition & public intake",
      "summary": "Apex regression suite covering the acquisition & public intake path.",
      "production": false,
      "dependsOn": [
        "PublicServiceRequestService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "PublicServiceRequestService"
    },
    {
      "name": "RealBssProvisioningGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Real BSS callout scaffold. Gated behind a feature flag and a Named Credential.",
      "production": true,
      "dependsOn": [
        "BssProvisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "ExternalApiService"
      ],
      "usedBy": [
        "BssProvisioningGatewayFactory"
      ],
      "testedBy": [
        "BssProvisioningGatewayFactoryTest"
      ],
      "entryPoints": []
    },
    {
      "name": "RealBssStatusReconciliationGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssStatusReconciliationGateway",
        "BssStatusRequest",
        "BssStatusResponse",
        "ExternalApiService"
      ],
      "usedBy": [
        "BssStatusReconciliationGatewayFactory"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "RenewalContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Renewal",
      "summary": "Data carrier for renewal requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "PricingService",
        "RenewalService"
      ],
      "usedBy": [
        "RenewalFulfilment",
        "RenewalIntake",
        "RenewalValidator",
        "RenewalWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalFulfilment",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Renewal",
      "summary": "Supporting class in the renewal layer.",
      "production": true,
      "dependsOn": [
        "RenewalContext",
        "RenewalPolicy",
        "RenewalWriter"
      ],
      "usedBy": [
        "RenewalIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Renewal",
      "summary": "Normalises renewal input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService",
        "RenewalContext",
        "RenewalFulfilment",
        "RenewalPolicy",
        "RenewalRepository",
        "RenewalService",
        "RenewalValidator"
      ],
      "usedBy": [
        "RenewalService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalOutreachBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Renewal",
      "summary": "Asynchronous renewal processing and scheduling.",
      "production": true,
      "dependsOn": [
        "RenewalOutreachService",
        "RenewalPolicy"
      ],
      "usedBy": [],
      "testedBy": [
        "RenewalOutreachServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "RenewalOutreachPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Renewal",
      "summary": "Encapsulates the renewal rules and decision thresholds.",
      "production": true,
      "dependsOn": [],
      "usedBy": [
        "RenewalOutreachRepository",
        "RenewalOutreachService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalOutreachRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Renewal",
      "summary": "Reads renewal records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "RenewalOutreachPolicy"
      ],
      "usedBy": [
        "RenewalOutreachService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalOutreachService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Renewal",
      "summary": "Renewal scan and outreach decisions at T-60/30/7, reusing the catalogue for new-plan quotes.",
      "production": true,
      "dependsOn": [
        "RenewalOutreachPolicy",
        "RenewalOutreachRepository"
      ],
      "usedBy": [
        "RenewalOutreachBatch"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalOutreachServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Renewal",
      "summary": "Apex regression suite covering the renewal path.",
      "production": false,
      "dependsOn": [
        "RenewalOutreachBatch",
        "SubscriptionStateMachine"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "RenewalOutreachService"
    },
    {
      "name": "RenewalPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Renewal",
      "summary": "Encapsulates the renewal rules and decision thresholds.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy",
        "PlanChangePolicy",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "RenewalFulfilment",
        "RenewalIntake",
        "RenewalOutreachBatch",
        "RenewalRepository",
        "RenewalService",
        "RenewalValidator",
        "RenewalWriter"
      ],
      "testedBy": [
        "RenewalServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "RenewalRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Renewal",
      "summary": "Reads renewal records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "RenewalPolicy"
      ],
      "usedBy": [
        "RenewalIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Renewal",
      "summary": "Renewal intake: same-terms or new-plan decision using the server catalogue.",
      "production": true,
      "dependsOn": [
        "RenewalIntake",
        "RenewalPolicy"
      ],
      "usedBy": [
        "RenewalContext",
        "RenewalIntake",
        "RenewalValidator"
      ],
      "testedBy": [
        "RenewalServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "RenewalServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Renewal",
      "summary": "Apex regression suite covering the renewal path.",
      "production": false,
      "dependsOn": [
        "LifecycleRequestService",
        "RenewalPolicy",
        "RenewalService",
        "SubscriptionStateMachine"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "RenewalService"
    },
    {
      "name": "RenewalValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Renewal",
      "summary": "Validates renewal input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "CatalogQueryService",
        "LifecycleRequestPolicy",
        "LifecycleRequestService",
        "RenewalContext",
        "RenewalPolicy",
        "RenewalService"
      ],
      "usedBy": [
        "RenewalIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "RenewalWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Renewal",
      "summary": "Owns the renewal DML and state transitions.",
      "production": true,
      "dependsOn": [
        "RenewalContext",
        "RenewalPolicy"
      ],
      "usedBy": [
        "RenewalFulfilment"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ServiceActivatedEventHandler",
      "role": "handler",
      "roleLabel": "Handler",
      "domain": "Activation",
      "summary": "Platform-event subscriber for post-activation work.",
      "production": true,
      "dependsOn": [
        "ActivationService",
        "IntegrationLogService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "ServiceActivatedEventPublisher",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Activation",
      "summary": "Supporting class in the activation layer.",
      "production": true,
      "dependsOn": [
        "ActivationContext",
        "ActivationService",
        "IntegrationCorrelation"
      ],
      "usedBy": [
        "ActivationService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SimulatedBssEquipmentSwapGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssEquipmentSwapGateway",
        "BssEquipmentSwapRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "EquipmentSwapBssClient"
      ],
      "testedBy": [
        "EquipmentSwapServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SimulatedBssPortabilityGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssPortabilityGateway",
        "BssPortabilityRequest",
        "BssProvisioningResponse"
      ],
      "usedBy": [
        "PortabilityBssClient"
      ],
      "testedBy": [
        "PortabilityServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SimulatedBssProvisioningGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Safe default gateway. Returns SIM-* references and never calls an external endpoint.",
      "production": true,
      "dependsOn": [
        "BssDeprovisioningGateway",
        "BssProvisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "BssSuspensionGateway"
      ],
      "usedBy": [
        "BssProvisioningGatewayFactory",
        "CancellationBssClient",
        "SuspensionBssClient"
      ],
      "testedBy": [
        "ActivationServiceTest",
        "BssProvisioningGatewayFactoryTest",
        "CancellationFulfilmentServiceTest",
        "SubscriptionWizardControllerTest",
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SimulatedBssStatusReconciliationGateway",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "BSS boundary",
      "summary": "Integration boundary for bss boundary; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssStatusReconciliationGateway",
        "BssStatusRequest",
        "BssStatusResponse"
      ],
      "usedBy": [
        "BssStatusReconciliationGatewayFactory"
      ],
      "testedBy": [
        "BssReconciliationTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SubscriptionMSISDNDuplicateHandler",
      "role": "handler",
      "roleLabel": "Handler",
      "domain": "Platform & data",
      "summary": "Detects duplicate MSISDN values across Subscription__c records before insert/update.",
      "production": true,
      "dependsOn": [],
      "usedBy": [],
      "testedBy": [
        "SubscriptionMSISDNDuplicateHandlerTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SubscriptionMSISDNDuplicateHandlerTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Platform & data",
      "summary": "Apex regression suite covering the platform & data path.",
      "production": false,
      "dependsOn": [
        "SubscriptionMSISDNDuplicateHandler"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "SubscriptionMSISDNDuplicateHandler"
    },
    {
      "name": "SubscriptionStateMachine",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Platform & data",
      "summary": "Enforces the allowed Subscription__c status transitions and blocks destructive state changes.",
      "production": true,
      "dependsOn": [
        "SubscriptionTriggerHandler"
      ],
      "usedBy": [
        "CancellationFulfilmentRepository",
        "CancellationFulfilmentValidator",
        "CancellationFulfilmentWriter",
        "CancellationScheduler",
        "CancellationValidator",
        "EquipmentSwapValidator",
        "PlanChangeAmender",
        "PlanChangeValidator",
        "PortabilityValidator",
        "RenewalPolicy",
        "SubscriptionTriggerHandler",
        "SuspensionPolicy",
        "SuspensionValidator"
      ],
      "testedBy": [
        "RenewalOutreachServiceTest",
        "RenewalServiceTest",
        "SubscriptionTriggerHandlerTest",
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SubscriptionTriggerHandler",
      "role": "handler",
      "roleLabel": "Handler",
      "domain": "Platform & data",
      "summary": "Single Subscription__c trigger handler for lifecycle validation, MSISDN uniqueness and no-hard-delete.",
      "production": true,
      "dependsOn": [
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "SubscriptionStateMachine"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SubscriptionTriggerHandlerTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Platform & data",
      "summary": "Apex regression suite covering the platform & data path.",
      "production": false,
      "dependsOn": [
        "SubscriptionStateMachine"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "SubscriptionTriggerHandler"
    },
    {
      "name": "SubscriptionWizardController",
      "role": "controller",
      "roleLabel": "LWC controller",
      "domain": "Portal & experience",
      "summary": "Aura/LWC entry point for the advisor five-step subscription wizard.",
      "production": true,
      "dependsOn": [
        "ActivationService",
        "CatalogQueryService",
        "OfferBuilderService"
      ],
      "usedBy": [
        "OfferBuilderService"
      ],
      "testedBy": [
        "SubscriptionWizardControllerTest"
      ],
      "entryPoints": [
        "LWC · subscriptionWizard"
      ]
    },
    {
      "name": "SubscriptionWizardControllerTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Portal & experience",
      "summary": "Apex regression suite covering the portal & experience path.",
      "production": false,
      "dependsOn": [
        "ActivationService",
        "BssProvisioningGateway",
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "SimulatedBssProvisioningGateway",
        "SubscriptionWizardController"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "SubscriptionWizardController"
    },
    {
      "name": "SuspensionApproval",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Suspension",
      "summary": "Supporting class in the suspension layer.",
      "production": true,
      "dependsOn": [
        "SuspensionContext",
        "SuspensionFulfilment",
        "SuspensionPolicy",
        "SuspensionRepository",
        "SuspensionService",
        "SuspensionValidator"
      ],
      "usedBy": [
        "SuspensionService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionApprovalService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Suspension",
      "summary": "Approval boundary for suspension and unfreeze requests.",
      "production": true,
      "dependsOn": [
        "SuspensionService"
      ],
      "usedBy": [],
      "testedBy": [
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SuspensionBssClient",
      "role": "gateway",
      "roleLabel": "Gateway",
      "domain": "Suspension",
      "summary": "Integration boundary for suspension; simulated unless the live flag is set.",
      "production": true,
      "dependsOn": [
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "BssSuspensionGateway",
        "SimulatedBssProvisioningGateway",
        "SuspensionContext",
        "SuspensionPolicy",
        "SuspensionService"
      ],
      "usedBy": [
        "SuspensionFulfilment"
      ],
      "testedBy": [
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SuspensionContext",
      "role": "dto",
      "roleLabel": "Data carrier",
      "domain": "Suspension",
      "summary": "Data carrier for suspension requests, responses or breakdowns.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse",
        "SuspensionService"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionBssClient",
        "SuspensionFulfilment",
        "SuspensionIntake",
        "SuspensionLogger",
        "SuspensionWriter"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionFulfilment",
      "role": "utility",
      "roleLabel": "Utility",
      "domain": "Suspension",
      "summary": "Supporting class in the suspension layer.",
      "production": true,
      "dependsOn": [
        "BssProvisioningResponse",
        "SuspensionBssClient",
        "SuspensionContext",
        "SuspensionLogger",
        "SuspensionPolicy",
        "SuspensionService",
        "SuspensionWriter"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionIntake",
      "role": "intake",
      "roleLabel": "Intake",
      "domain": "Suspension",
      "summary": "Normalises suspension input and assembles the service request.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestService",
        "SuspensionContext",
        "SuspensionFulfilment",
        "SuspensionPolicy",
        "SuspensionRepository",
        "SuspensionService",
        "SuspensionValidator"
      ],
      "usedBy": [
        "SuspensionService"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionLogger",
      "role": "logger",
      "roleLabel": "Logger",
      "domain": "Suspension",
      "summary": "Structured audit logger for suspension.",
      "production": true,
      "dependsOn": [
        "SuspensionContext",
        "SuspensionPolicy"
      ],
      "usedBy": [
        "SuspensionFulfilment"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionPolicy",
      "role": "policy",
      "roleLabel": "Policy",
      "domain": "Suspension",
      "summary": "Encapsulates the suspension rules and decision thresholds.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy",
        "SubscriptionStateMachine"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionBssClient",
        "SuspensionFulfilment",
        "SuspensionIntake",
        "SuspensionLogger",
        "SuspensionRepository",
        "SuspensionService",
        "SuspensionValidator",
        "SuspensionWriter"
      ],
      "testedBy": [
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SuspensionRepository",
      "role": "repository",
      "roleLabel": "Repository",
      "domain": "Suspension",
      "summary": "Reads suspension records behind the service boundary.",
      "production": true,
      "dependsOn": [
        "SuspensionPolicy"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionService",
      "role": "service",
      "roleLabel": "Service facade",
      "domain": "Suspension",
      "summary": "Suspension and unfreeze intake; the commitment clock keeps running.",
      "production": true,
      "dependsOn": [
        "SuspensionApproval",
        "SuspensionIntake",
        "SuspensionPolicy"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionApprovalService",
        "SuspensionBssClient",
        "SuspensionContext",
        "SuspensionFulfilment",
        "SuspensionIntake",
        "SuspensionValidator"
      ],
      "testedBy": [
        "SuspensionServiceTest"
      ],
      "entryPoints": []
    },
    {
      "name": "SuspensionServiceTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Suspension",
      "summary": "Apex regression suite covering the suspension path.",
      "production": false,
      "dependsOn": [
        "BssProvisioningRequest",
        "BssProvisioningResponse",
        "BssSuspensionGateway",
        "SimulatedBssProvisioningGateway",
        "SubscriptionStateMachine",
        "SuspensionApprovalService",
        "SuspensionBssClient",
        "SuspensionPolicy",
        "SuspensionService"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "SuspensionService"
    },
    {
      "name": "SuspensionValidator",
      "role": "validator",
      "roleLabel": "Validator",
      "domain": "Suspension",
      "summary": "Validates suspension input before any DML or gateway call.",
      "production": true,
      "dependsOn": [
        "LifecycleRequestPolicy",
        "LifecycleRequestService",
        "SubscriptionStateMachine",
        "SuspensionPolicy",
        "SuspensionService"
      ],
      "usedBy": [
        "SuspensionApproval",
        "SuspensionIntake"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "SuspensionWriter",
      "role": "writer",
      "roleLabel": "Writer",
      "domain": "Suspension",
      "summary": "Owns the suspension DML and state transitions.",
      "production": true,
      "dependsOn": [
        "SuspensionContext",
        "SuspensionPolicy"
      ],
      "usedBy": [
        "SuspensionFulfilment"
      ],
      "testedBy": [],
      "entryPoints": []
    },
    {
      "name": "WizardStateCleanupBatch",
      "role": "batch",
      "roleLabel": "Async batch",
      "domain": "Portal & experience",
      "summary": "Asynchronous portal & experience processing and scheduling.",
      "production": true,
      "dependsOn": [],
      "usedBy": [],
      "testedBy": [
        "WizardStateCleanupBatchTest"
      ],
      "entryPoints": []
    },
    {
      "name": "WizardStateCleanupBatchTest",
      "role": "test",
      "roleLabel": "Test suite",
      "domain": "Portal & experience",
      "summary": "Apex regression suite covering the portal & experience path.",
      "production": false,
      "dependsOn": [
        "WizardStateCleanupBatch"
      ],
      "usedBy": [],
      "testedBy": [],
      "entryPoints": [],
      "covers": "WizardStateCleanupBatch"
    }
  ],
  "flows": [
    {
      "name": "Customer_Request_Intake",
      "label": "Create Request",
      "processType": "Flow",
      "description": "Advisor-facing screen Flow. Collects a lifecycle request and calls the LifecycleRequestService invocable action.",
      "actions": [
        {
          "name": "Create_Request",
          "label": "Create Request",
          "actionName": "LifecycleRequestService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "LifecycleRequestService"
      ],
      "subflows": [],
      "components": [],
      "objects": []
    },
    {
      "name": "Engagement_Breach_Amount_Required",
      "label": "Engagement Breach Amount Required",
      "processType": "AutoLaunchedFlow",
      "description": "Auto-launched validation Flow. Requires a breach amount when an Engagement__c is breached.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [],
      "objects": [
        "Engagement__c"
      ]
    },
    {
      "name": "Engagement_Duration_Must_Match_Commitment",
      "label": "Engagement Duration Must Match Commitment",
      "processType": "AutoLaunchedFlow",
      "description": "Auto-launched validation Flow. Keeps Engagement__c duration aligned with the committed QuoteLineItem and Subscription__c.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [],
      "objects": [
        "Subscription__c",
        "QuoteLineItem",
        "Engagement__c"
      ]
    },
    {
      "name": "Equipment_Swap",
      "label": "Submit Equipment Swap",
      "processType": "Flow",
      "description": "Equipment swap intake Flow. Calls EquipmentSwapService with the selected Asset context.",
      "actions": [
        {
          "name": "Submit_Swap",
          "label": "Submit Equipment Swap",
          "actionName": "EquipmentSwapService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "EquipmentSwapService"
      ],
      "subflows": [],
      "components": [],
      "objects": []
    },
    {
      "name": "Equipment_Swap_Approval",
      "label": "Apply Approved Equipment Swap",
      "processType": "Flow",
      "description": "Equipment swap approval Flow. Calls EquipmentSwapApprovalService to apply the approved replacement.",
      "actions": [
        {
          "name": "Apply_Swap",
          "label": "Apply Approved Equipment Swap",
          "actionName": "EquipmentSwapApprovalService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "EquipmentSwapApprovalService"
      ],
      "subflows": [],
      "components": [],
      "objects": []
    },
    {
      "name": "Order_Activation_Validate",
      "label": "Activate Order",
      "processType": "Flow",
      "description": "Activation Flow. Calls ActivationService for the Order and preserves the Ready/Activating/Activated state machine.",
      "actions": [
        {
          "name": "Activate_Order",
          "label": "Activate Order",
          "actionName": "ActivationService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "ActivationService"
      ],
      "subflows": [],
      "components": [],
      "objects": [
        "Order"
      ]
    },
    {
      "name": "Portability_Confirmation",
      "label": "Apply Port Confirmation",
      "processType": "Flow",
      "description": "Portability confirmation Flow. Calls PortabilityConfirmationService to apply the confirmed port.",
      "actions": [
        {
          "name": "Apply_Confirmation",
          "label": "Apply Port Confirmation",
          "actionName": "PortabilityConfirmationService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "PortabilityConfirmationService"
      ],
      "subflows": [],
      "components": [],
      "objects": []
    },
    {
      "name": "Portability_Request",
      "label": "Submit Port Request",
      "processType": "Flow",
      "description": "Portability intake Flow. Calls PortabilityService with MSISDN and donor-carrier context.",
      "actions": [
        {
          "name": "Submit_Port",
          "label": "Submit Port Request",
          "actionName": "PortabilityService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "PortabilityService"
      ],
      "subflows": [],
      "components": [],
      "objects": []
    },
    {
      "name": "Portal_Home",
      "label": "Portal Home",
      "processType": "Flow",
      "description": "Portal home data provider. Scopes Contact, Subscription__c and Customer_Request__c data, then renders portalHome.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [
        "c:portalHome"
      ],
      "objects": [
        "Contact",
        "Subscription__c",
        "Customer_Request__c"
      ]
    },
    {
      "name": "Portal_My_Subscriptions",
      "label": "Portal My Subscriptions",
      "processType": "Flow",
      "description": "Portal subscription provider. Uses the signed-in Contact and renders portalSubscriptions.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [
        "c:portalSubscriptions"
      ],
      "objects": [
        "Contact",
        "Subscription__c"
      ]
    },
    {
      "name": "Portal_Request_Intake",
      "label": "Create Request",
      "processType": "Flow",
      "description": "Authenticated portal screen Flow. Wires portalRequestForm, portalRequestSuccess and the shared feedback screens to the request facade.",
      "actions": [
        {
          "name": "Create_Request",
          "label": "Create Request",
          "actionName": "LifecycleRequestService",
          "actionType": "apex"
        }
      ],
      "apex": [
        "LifecycleRequestService"
      ],
      "subflows": [],
      "components": [
        "c:portalRequestFeedback",
        "c:portalRequestForm",
        "c:portalRequestSuccess"
      ],
      "objects": [
        "ATS_Feature_Flags__c",
        "Contact",
        "Subscription__c"
      ]
    },
    {
      "name": "Portal_Track_Requests",
      "label": "Portal Track Requests",
      "processType": "Flow",
      "description": "Portal request tracker. Filters Customer_Request__c by Contact and renders portalRequests with deep-link support.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [
        "c:portalRequests"
      ],
      "objects": [
        "Contact",
        "Customer_Request__c",
        "Subscription__c"
      ]
    },
    {
      "name": "Public_New_Service_Request",
      "label": "Public New Service Request",
      "processType": "Flow",
      "description": "Guest Start Service Flow. Captures a prospect and routes a Lead to the New Service Requests queue.",
      "actions": [],
      "apex": [],
      "subflows": [],
      "components": [],
      "objects": [
        "Lead",
        "Group"
      ]
    }
  ],
  "lwcs": [
    {
      "name": "portalHome",
      "description": "Portal landing page. Greeting, active lines and open requests from server-scoped Flow data.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_Home"
      ]
    },
    {
      "name": "portalLoginShell",
      "description": "Login / self-registration shell using standard Experience Cloud components with the Allos brand.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightning__AppPage",
        "lightning__HomePage",
        "lightning__RecordPage",
        "lightningCommunity__Page",
        "lightningCommunity__Default"
      ],
      "flowScreens": []
    },
    {
      "name": "portalRequestFeedback",
      "description": "Shared themed feedback screen for validation, failure, no-customer and portal-disabled states.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_Request_Intake"
      ]
    },
    {
      "name": "portalRequestForm",
      "description": "Authenticated request form. It sends only request type, line, plan, commitment and device choices; prices are server-computed.",
      "apex": [
        "PortalCatalogPricingService"
      ],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_Request_Intake"
      ]
    },
    {
      "name": "portalRequests",
      "description": "Track My Requests. Deep-link selection, highlight, scroll-to-detail and Contact-scoped filtering.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_Track_Requests"
      ]
    },
    {
      "name": "portalRequestSuccess",
      "description": "Branded success screen with reference number, status, next steps and a deep link into Track My Requests.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_Request_Intake"
      ]
    },
    {
      "name": "portalStartService",
      "description": "Public guest Start Service page. Renders indicative list prices and creates a Lead; it never sends customer IDs.",
      "apex": [
        "PublicServiceRequestService"
      ],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default"
      ],
      "flowScreens": []
    },
    {
      "name": "portalStartServiceLink",
      "description": "Small public navigation helper for the Start Service route.",
      "apex": [],
      "labels": [],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default"
      ],
      "flowScreens": []
    },
    {
      "name": "portalSubscriptions",
      "description": "My Subscriptions. Read-only active lines and equipment from server-scoped Flow data.",
      "apex": [],
      "labels": [
        "Allo_Portal_LogoUrl"
      ],
      "targets": [
        "lightningCommunity__Page",
        "lightningCommunity__Default",
        "lightning__FlowScreen"
      ],
      "flowScreens": [
        "Portal_My_Subscriptions"
      ]
    },
    {
      "name": "subscriptionWizard",
      "description": "Five-step advisor subscription wizard. Renders catalogue offers and server quotes; it never calculates money.",
      "apex": [
        "SubscriptionWizardController",
        "CatalogQueryService"
      ],
      "labels": [],
      "targets": [
        "lightning__RecordPage"
      ],
      "flowScreens": []
    }
  ],
  "triggers": [
    {
      "name": "CdcAssetTrigger",
      "object": "AssetChangeEvent",
      "handlers": [
        "CdcReportingService"
      ],
      "description": "Routes AssetChangeEvent events into CdcReportingService."
    },
    {
      "name": "CdcCustomerRequestTrigger",
      "object": "Customer_Request__ChangeEvent",
      "handlers": [
        "CdcReportingService"
      ],
      "description": "Routes Customer_Request__ChangeEvent events into CdcReportingService."
    },
    {
      "name": "CdcEligibilityTrigger",
      "object": "Eligibility__ChangeEvent",
      "handlers": [
        "CdcReportingService"
      ],
      "description": "Routes Eligibility__ChangeEvent events into CdcReportingService."
    },
    {
      "name": "CdcEngagementTrigger",
      "object": "Engagement__ChangeEvent",
      "handlers": [
        "CdcReportingService"
      ],
      "description": "Routes Engagement__ChangeEvent events into CdcReportingService."
    },
    {
      "name": "CdcSubscriptionTrigger",
      "object": "Subscription__ChangeEvent",
      "handlers": [
        "CdcReportingService"
      ],
      "description": "Routes Subscription__ChangeEvent events into CdcReportingService."
    },
    {
      "name": "IntegrationLogEventTrigger",
      "object": "Integration_Log_Event__e",
      "handlers": [
        "IntegrationLogEventHandler"
      ],
      "description": "Routes Integration_Log_Event__e events into IntegrationLogEventHandler."
    },
    {
      "name": "ServiceActivatedEventTrigger",
      "object": "Service_Activated__e",
      "handlers": [
        "ServiceActivatedEventHandler"
      ],
      "description": "Routes Service_Activated__e events into ServiceActivatedEventHandler."
    },
    {
      "name": "SubscriptionMSISDNTrigger",
      "object": "Subscription__c",
      "handlers": [
        "SubscriptionTriggerHandler",
        "SubscriptionMSISDNDuplicateHandler"
      ],
      "description": "Routes Subscription__c events into SubscriptionTriggerHandler, SubscriptionMSISDNDuplicateHandler."
    }
  ],
  "paths": [
    {
      "id": "public",
      "label": "Public lead",
      "subtitle": "Guest Start Service → Lead queue",
      "description": "The guest page is a pricing read plus a Lead write. It never trusts a client price and never accepts a customer identity.",
      "steps": [
        {
          "label": "portalStartService",
          "kind": "LWC",
          "detail": "Renders indicative list prices and sends contact + plan inputs only."
        },
        {
          "label": "PublicServiceRequestService",
          "kind": "Apex",
          "detail": "Validates the form, resolves the plan by code/name and builds the Lead."
        },
        {
          "label": "CatalogQueryService",
          "kind": "Apex",
          "detail": "Sole catalogue read path. Reads public plans and active pricebook list prices."
        },
        {
          "label": "Lead",
          "kind": "Data",
          "detail": "Routed to New Service Requests; a pricebook outage never blocks a prospect."
        }
      ]
    },
    {
      "id": "portal",
      "label": "Portal request",
      "subtitle": "Authenticated Flow + LWC → request + Case",
      "description": "The browser sends choices, not money or identity. The Flow calls one invocable facade; the server derives, validates, prices and writes.",
      "steps": [
        {
          "label": "portalRequestForm",
          "kind": "LWC",
          "detail": "Plan, commitment, device, line and cancellation choices. No price is trusted."
        },
        {
          "label": "PortalCatalogPricingService",
          "kind": "Apex",
          "detail": "Portal catalogue + price preview; every number comes from PricingService."
        },
        {
          "label": "Portal_Request_Intake",
          "kind": "Flow",
          "detail": "Themed screen Flow with review, inline validation, feedback and success screens."
        },
        {
          "label": "LifecycleRequestService",
          "kind": "Apex",
          "detail": "Single request facade. Derives Account/Contact from $User.ContactId."
        },
        {
          "label": "LifecycleRequestIntake",
          "kind": "Apex",
          "detail": "Validates, builds, writes and looks up the request number."
        },
        {
          "label": "Customer_Request__c + Case",
          "kind": "Data",
          "detail": "The request stores the server quote snapshot and the linked Case."
        }
      ]
    },
    {
      "id": "activation",
      "label": "Activation",
      "subtitle": "Advisor quote → BSS boundary",
      "description": "Local records and the BSS call share one transaction. The activation key makes a double-click a safe no-op.",
      "steps": [
        {
          "label": "subscriptionWizard",
          "kind": "LWC",
          "detail": "Five-step advisor journey; renders server-priced offers."
        },
        {
          "label": "OfferBuilderService",
          "kind": "Apex",
          "detail": "Creates the priced quote without doing arithmetic in Flow."
        },
        {
          "label": "ActivationService",
          "kind": "Apex",
          "detail": "Savepoint, idempotency check and orchestration."
        },
        {
          "label": "ActivationProvisioner + Writers",
          "kind": "Apex",
          "detail": "Local Asset, Subscription and Engagement state transitions."
        },
        {
          "label": "BssProvisioningGateway",
          "kind": "Gateway",
          "detail": "Simulated by default; real gateway is flag-gated."
        },
        {
          "label": "Service_Activated__e + Integration_Log__c",
          "kind": "Data",
          "detail": "Post-commit event and audit trail survive rollback."
        }
      ]
    },
    {
      "id": "cancellation",
      "label": "Cancellation",
      "subtitle": "Request → approval → batch → BSS",
      "description": "Cancellation is not a direct field edit. It is a request, an approval decision, a scheduled fulfilment item and a BSS-first write.",
      "steps": [
        {
          "label": "portalRequestForm",
          "kind": "LWC",
          "detail": "Restricted reason code plus a date at least 30 days out."
        },
        {
          "label": "LifecycleRequestService",
          "kind": "Apex",
          "detail": "Normalises the reason, validates notice and builds the request."
        },
        {
          "label": "CancellationService",
          "kind": "Apex",
          "detail": "Cancellation context and approval routing."
        },
        {
          "label": "CancellationFulfilmentBatch",
          "kind": "Batch",
          "detail": "Picks approved items when the effective date arrives."
        },
        {
          "label": "CancellationFulfilmentService",
          "kind": "Apex",
          "detail": "Calls BSS before local status, Asset and Contract writes."
        },
        {
          "label": "CancellationBssClient",
          "kind": "Gateway",
          "detail": "Dedicated boundary; failure rolls local changes back."
        }
      ]
    },
    {
      "id": "plan",
      "label": "Plan change",
      "subtitle": "Target plan → server quote → approval",
      "description": "The customer picks the target plan. The quote is recomputed server-side and stored on the request; the current plan stays live until approval.",
      "steps": [
        {
          "label": "portalRequestForm",
          "kind": "LWC",
          "detail": "Excludes the current plan and shows the current → new monthly difference."
        },
        {
          "label": "PortalCatalogPricingService",
          "kind": "Apex",
          "detail": "Loads eligible target plans and commitment totals."
        },
        {
          "label": "LifecycleRequestService",
          "kind": "Apex",
          "detail": "Stores the server quote snapshot on Customer_Request__c."
        },
        {
          "label": "PlanChangeService",
          "kind": "Apex",
          "detail": "Plan-change context, target validation and approval routing."
        },
        {
          "label": "PlanChangeApprovalService",
          "kind": "Apex",
          "detail": "Approval boundary; delegates to PlanChangeApproval."
        },
        {
          "label": "PlanChangeApproval",
          "kind": "Apex",
          "detail": "Uses the stored quote and amends the source line."
        }
      ]
    },
    {
      "id": "integration",
      "label": "Integration",
      "subtitle": "Facade → outbox → audit row",
      "description": "External calls are metadata-driven and secrets stay in Named Credentials. Audit is an outbox event, not a synchronous afterthought.",
      "steps": [
        {
          "label": "ExternalApiService",
          "kind": "Apex",
          "detail": "Single integration facade; validates and delegates."
        },
        {
          "label": "ExternalApiCall",
          "kind": "Apex",
          "detail": "Request construction and callout execution."
        },
        {
          "label": "IntegrationLogService",
          "kind": "Apex",
          "detail": "Captures method, operation and byte count — no raw PII."
        },
        {
          "label": "Integration_Log_Event__e",
          "kind": "Event",
          "detail": "Published with PublishImmediately so audit survives rollback."
        },
        {
          "label": "IntegrationLogEventHandler",
          "kind": "Apex",
          "detail": "Bulk subscriber writes the audit row."
        },
        {
          "label": "Integration_Log__c",
          "kind": "Data",
          "detail": "Correlated, retention-managed and free of customer payloads."
        }
      ]
    }
  ]
};
