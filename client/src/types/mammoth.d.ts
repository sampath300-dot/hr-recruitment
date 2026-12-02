declare module "mammoth" {
  interface ExtractResult {
    value: string;
    messages: Array<{ type: string; message: string }>;
  }

  interface Mammoth {
    extractRawText(input: {
      arrayBuffer?: ArrayBuffer;
      buffer?: ArrayBuffer;
      path?: string;
    }): Promise<ExtractResult>;
  }

  const mammoth: Mammoth;
  export default mammoth;
}
