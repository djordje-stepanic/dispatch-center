// The library does not depend on Vite types, so it declares the imports it uses.
declare module '*.module.css' {
  const classes: Readonly<Record<string, string>>;

  export default classes;
}

declare module '*.css?raw' {
  const content: string;

  export default content;
}
