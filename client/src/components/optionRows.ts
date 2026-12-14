export type EditorOption = {
  key: number;
  text: string;
  isCorrect: boolean;
};

export type ApiOptionLike = {
  text: string;
  isCorrect: boolean;
};

let nextKey = 1;

export function createEmptyOption(isCorrect = false): EditorOption {
  return {
    key: nextKey++,
    text: "",
    isCorrect,
  };
}

export function toEditorOptions(apiOptions: ApiOptionLike[]): EditorOption[] {
  return apiOptions.map((opt) => ({
    key: nextKey++,
    text: opt.text,
    isCorrect: opt.isCorrect,
  }));
}
