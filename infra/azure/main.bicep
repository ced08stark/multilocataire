// Azure Container Apps : une application, des révisions multiples (canary puis 100 % du trafic).
// Premier déploiement : voir docs/DEPLOIEMENT-AZURE.md (le registre et l'image doivent exister avant).
//   az deployment group create -g <groupe> -f infra/azure/main.bicep -p acrName=<registre> image=<registre>.azurecr.io/career-sites:<version>

@description('Nom de l\'application Container Apps.')
param appName string = 'career-sites'

@description('Région Azure (Canada : résidence des données au Canada).')
param location string = 'canadacentral'

@description('Nom du registre Azure Container Registry (unique dans tout Azure, lettres et chiffres).')
param acrName string

@description('Image à déployer, ex. <registre>.azurecr.io/career-sites:<version>.')
param image string

@description('''Hôtes où ?tenant=<slug> choisit l'organisation. « ---canary. » : seulement l'URL de la révision canary.
Pour une démo sans domaines personnalisés : « azurecontainerapps.io » (l'adresse publique Azure accepte alors ?tenant=).''')
param previewHostMarker string = '---canary.'

var acrPullRoleId = '7f951dda-4ed3-4680-a7ca-43fe172d538d'

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: false }
}

// Identité créée avant l'application, et autorisée à tirer les images (AcrPull) avant le premier démarrage.
resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${appName}-identity'
  location: location
}

resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, identity.id, acrPullRoleId)
  scope: acr
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', acrPullRoleId)
  }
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
  dependsOn: [acrPull]
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${identity.id}': {} }
  }
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      // Plusieurs révisions actives : la nouvelle (étiquette canary) reçoit 0 % du trafic tant qu'elle n'est pas vérifiée.
      activeRevisionsMode: 'Multiple'
      ingress: {
        external: true
        targetPort: 3000
        transport: 'auto'
      }
      registries: [{ server: acr.properties.loginServer, identity: identity.id }]
    }
    template: {
      containers: [
        {
          name: 'web'
          image: image
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'PREVIEW_HOST_MARKER', value: previewHostMarker }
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

output url string = 'https://${app.properties.configuration.ingress.fqdn}'
output environmentDomain string = env.properties.defaultDomain
