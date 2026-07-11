export type ExampleBlock = {
  title?: string;
  description: string;
  code: string;
  language: string;
};

export type FeatureExample = {
  setup?: ExampleBlock;
  usage: ExampleBlock;
};

export const FEATURE_EXAMPLES: Record<string, FeatureExample> = {};
