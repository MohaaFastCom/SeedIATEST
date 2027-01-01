const REPO = "https://github.com/MohaaFastCom/SeedIATEST";

/** Asset officiel. Si le .jar de la release est recompilé, mettre à jour sha256. */
export const PLUGIN = {
  version: "v1.1.0",
  url: `${REPO}/releases/download/v1.1.0/SeedBridge.jar`,
  sha256: "cf64a7508e001dfa37b3426f36a8253930ce4105d24f71017ae1f72a1590ae86",
  release: `${REPO}/releases/tag/v1.1.0`,
  build: `${REPO}/actions/workflows/build-plugin.yml`,
};
