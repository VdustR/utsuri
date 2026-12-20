export default {
  "*.{js,mjs,ts,tsx}": ["vp lint --fix --deny-warnings", "vp fmt"],
  "*.{json,yml,yaml}": "vp fmt",
};
