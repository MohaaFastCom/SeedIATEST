const REPO = "https://github.com/MohaaFastCom/SeedIATEST";

/** Asset officiel. Si le .jar de la release est recompilé, mettre à jour sha256. */
export const PLUGIN = {
  version: "v1.1.0",
  url: `${REPO}/releases/download/v1.1.0/SeedBridge.jar`,
  sha256: "3e4fa9e992436a75c246b93b3400f469d15d8c2267ff2a906800c2047a188325",
  release: `${REPO}/releases/tag/v1.1.0`,
  build: `${REPO}/actions/workflows/build-plugin.yml`,
};
