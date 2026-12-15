declare module "*.vue" {
  import Vue from "vue";
  export default Vue;
}

declare module "*.png" {
  const assetUrl: string;
  export default assetUrl;
}
