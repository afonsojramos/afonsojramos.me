export type AstroSSRResult = {
  request?: Request;
  createAstro(astroGlobal: Record<string, unknown>, props: unknown): Record<string, unknown>;
};

export type RendererContext = {
  result: AstroSSRResult;
};
