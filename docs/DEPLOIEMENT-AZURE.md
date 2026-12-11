# Déployer sur Azure

Ce guide déploie l'application unique sur **Azure Container Apps** : un registre d'images, une image Docker,
une application à révisions multiples. Comptez 20 à 30 minutes la première fois.

> **Non testé sur un vrai compte Azure.** Le Bicep et les commandes n'ont pas encore été exécutés.
> Validez le Bicep à l'étape 1 avant de déployer, et signalez toute erreur.

## Ce qu'il faut

- Un **abonnement Azure** (un essai gratuit convient, voir la note de l'étape 4).
- **Azure CLI** : `winget install -e --id Microsoft.AzureCLI`, puis rouvrir le terminal.
- Le dépôt, dans **Git Bash**, sur `main`, sans modification en cours (`git status`).

**Coût, en ordre de grandeur** : le registre Basic coûte quelques dollars par mois. L'application tourne en continu
(une réplique minimum, 0,5 vCPU, 1 Gio), soit quelques dizaines de dollars par mois.
Vérifiez avec la calculatrice de prix Azure. **Après la démo, supprimez tout (étape 9)** : la facturation s'arrête.

## 1. Se connecter et valider le Bicep

```bash
cd "/d/MON TRAVAIL/projet _multilocataire"
az login
az account show --query name -o tsv      # l'abonnement utilisé
az bicep build --file infra/azure/main.bicep --stdout > /dev/null && echo "Bicep valide"
```

## 2. Choisir les noms

```bash
RG=rg-careers                 # groupe de ressources
LOC=canadacentral             # données hébergées au Canada
ACR=acrcareers$RANDOM         # registre : unique dans tout Azure, lettres et chiffres seulement
APP=career-sites
VERSION=$(git rev-parse --short HEAD)
echo "Registre : $ACR"        # notez-le : il servira pour les déploiements suivants
```

## 3. Créer le groupe et le registre

```bash
az provider register --namespace Microsoft.App --wait
az provider register --namespace Microsoft.OperationalInsights --wait
az provider register --namespace Microsoft.ContainerRegistry --wait
az group create -n $RG -l $LOC
az acr create -n $ACR -g $RG --sku Basic
```

## 4. Construire l'image dans Azure

Pas besoin de Docker sur le poste : Azure construit l'image à partir du dépôt (5 à 10 minutes).

```bash
az acr build -r $ACR -t career-sites:$VERSION -f infra/azure/Dockerfile .
```

> Sous Windows, si la commande s'arrête sur `[WinError 3]` dans `node_modules` (chemins trop longs, que
> `az` parcourt avant d'appliquer `.dockerignore`), construisez depuis une copie propre du commit :
> `rm -rf /c/acrsrc && mkdir /c/acrsrc && git archive HEAD | tar -x -C /c/acrsrc && az acr build -r $ACR -t career-sites:$VERSION -f infra/azure/Dockerfile 'C:\acrsrc'`

> Si Azure répond `TasksOperationsNotAllowed`, votre abonnement (souvent un essai gratuit) n'autorise pas la
> construction dans le registre. Installez Docker Desktop, puis :
> `az acr login -n $ACR && docker build -f infra/azure/Dockerfile -t $ACR.azurecr.io/career-sites:$VERSION . && docker push $ACR.azurecr.io/career-sites:$VERSION`

## 5. Créer l'application

```bash
az deployment group create -g $RG -f infra/azure/main.bicep \
  -p acrName=$ACR image=$ACR.azurecr.io/career-sites:$VERSION previewHostMarker=azurecontainerapps.io \
  --query properties.outputs.url.value -o tsv
```

La commande affiche l'adresse de l'application, du type `https://career-sites.<…>.canadacentral.azurecontainerapps.io`.

**Pourquoi `previewHostMarker=azurecontainerapps.io` ?** En production, c'est le nom de domaine qui choisit l'organisation.
Les domaines des organisations d'exemple sont fictifs (`.example`), et aucun ne pointe vers Azure.
Ce paramètre autorise donc `?tenant=` sur l'adresse Azure, pour la démo. Avec de vrais domaines, gardez la valeur par défaut (`---canary.`).

## 6. Voir les sites

- `https://<adresse>/` : CSS de la Montagne (l'organisation par défaut).
- `https://<adresse>/?tenant=cirquenord` : le cirque. Le paramètre est mémorisé, puis retiré de l'URL.
- `https://<adresse>/?tenant=epiceriesboreal` : l'épicerie.
- `https://<adresse>/?tenant=org-042` : une des 100 organisations générées.

`/_preview` n'existe pas en production : c'est voulu.

## 7. Les déploiements suivants : une seule opération

Après une modification sur `main` :

```bash
AZ_RESOURCE_GROUP=$RG AZ_ACR_NAME=$ACR AZ_CONTAINER_APP=$APP DRY_RUN=false \
  bash infra/azure/deploy.sh $(git rev-parse HEAD)
```

Le script construit l'image et crée une révision sans trafic, étiquetée `canary`. Il vérifie ensuite les 3 sites témoins sur
l'URL de cette révision, puis lui donne 100 % du trafic. Si un site témoin ne répond pas, le trafic reste sur l'ancienne révision.

**Retour arrière**, en une commande :

```bash
az containerapp revision list -g $RG -n $APP -o table      # trouver la révision précédente
AZ_RESOURCE_GROUP=$RG AZ_CONTAINER_APP=$APP DRY_RUN=false bash infra/azure/rollback.sh <révision>
```

## 8. Optionnel : déploiement automatique par la CI

Sans ces réglages, le job « Livrer » de la CI reste en `dry-run`, et c'est ce qu'il faut pour un dépôt public remis au jury.
Pour que chaque fusion sur `main` déploie vraiment :

```bash
az ad sp create-for-rbac --name career-sites-ci --role contributor \
  --scopes $(az group show -n $RG --query id -o tsv) --json-auth
```

Dans GitHub, onglet **Settings › Secrets and variables › Actions** :

- **Secret** `AZURE_CREDENTIALS` : le JSON affiché par la commande (ne le collez nulle part ailleurs) ;
- **Variables** `AZ_RESOURCE_GROUP`, `AZ_ACR_NAME`, `AZ_CONTAINER_APP` : les valeurs de l'étape 2.

## 9. Tout supprimer après la démo

```bash
az group delete -n $RG --yes --no-wait
```

Le groupe, le registre, l'application et les journaux sont supprimés, et la facturation s'arrête.

## Plus tard : de vrais domaines

Pour une vraie organisation dont le domaine est, par exemple, `carrieres.exemple.com` :

1. Ajoutez ce domaine dans `domains` de son `tenant.json` (demande de fusion, validée par la CI).
2. Chez le fournisseur DNS du domaine : un enregistrement `CNAME` vers l'adresse de l'application, et l'enregistrement `TXT asuid`
   indiqué par `az containerapp show -g $RG -n $APP --query properties.customDomainVerificationId -o tsv`.
3. `az containerapp hostname add -g $RG -n $APP --hostname carrieres.exemple.com`
4. `az containerapp hostname bind -g $RG -n $APP --hostname carrieres.exemple.com --environment $APP-env --validation-method CNAME`
   (certificat HTTPS géré par Azure, gratuit).
