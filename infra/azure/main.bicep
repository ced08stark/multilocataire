// Azure Container Apps : une application, des révisions multiples (canary puis 100 % du trafic).
// Déploiement : az deployment group create -g <groupe> -f infra/azure/main.bicep -p image=<acr>/career-sites:<sha>

@description('Nom de l\'application Container Apps.')
param appName string = 'career-sites'

@description('Région Azure (Canada : résidence des données au Canada).')
param location string = 'canadacentral'

@description('Image à déployer, ex. acrcareers.azurecr.io/career-sites:<sha>.')
param image string

@description('Nom du registre Azure Container Registry.')
param acrName string = 'acrcareers'

@description('Domaines personnalisés des organisations (un certificat géré par domaine).')
param customDomains array = []

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: false }
}

// Journaux : seules les sorties de l'application y vont ; elle n'y écrit aucun renseignement personnel.
resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${appName}-logs'
  location: location
  properties: { sku: { name: 'PerGB2018' }, retentionInDays: 30 }
}

resource env 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${appName}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      // Plusieurs révisions actives : la nouvelle (étiquette canary) reçoit 0 % du trafic tant qu'elle n'est pas vérifiée.
      activeRevisionsMode: 'Multiple'
      ingress: {
        external: true
        targetPort: 3000
        transport: 'auto'
        customDomains: [for domain in customDomains: { name: domain, bindingType: 'SniEnabled' }]
      }
      registries: [{ server: acr.properties.loginServer, identity: 'system' }]
    }
    template: {
      containers: [
        {
          name: 'web'
          image: image
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            // URL de l'étiquette canary : ?tenant= y est accepté pour vérifier les sites témoins.
            { name: 'PREVIEW_HOST_MARKER', value: '---canary.' }
          ]
          probes: [
            { type: 'Liveness', tcpSocket: { port: 3000 } }
          ]
        }
      ]
      scale: { minReplicas: 1, maxReplicas: 10 }
    }
  }
}

// Le registre autorise l'application à tirer les images (AcrPull), sans mot de passe.
resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, app.id, 'acrpull')
  scope: acr
  properties: {
    principalId: app.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
  }
}

output fqdn string = app.properties.configuration.ingress.fqdn
output environmentDomain string = env.properties.defaultDomain
