export const FormFieldKey = {
  articleId: "articleId",
} as const;

export type FormValues = {
  [FormFieldKey.articleId]: string;
};
