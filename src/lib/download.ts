const REPO = "https://github.com/MohaaFastCom/SeedIATEST";

/** Asset officiel. Si le .jar de la release est recompilé, mettre à jour sha256. */
export const PLUGIN = {
  version: "v1.1.0",
  url: `${REPO}/releases/download/v1.1.0/SeedBridge.jar`,
  sha256: "6c2be7831501f391ad01d4b72dd78af2de4fd9a4eb2fc2b9293f791aaf3af727",
  release: `${REPO}/releases/tag/v1.1.0`,
  build: `${REPO}/actions/workflows/build-plugin.yml`,
};
