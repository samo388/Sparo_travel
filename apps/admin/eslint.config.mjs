import base from "@sparo/config/eslint";
import next from "eslint-config-next/core-web-vitals";

const config = [...base, ...next];

export default config;
