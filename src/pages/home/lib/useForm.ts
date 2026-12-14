import { useForm as useTanStackForm } from "@tanstack/react-form";

import { formSchema } from "../config/Form";
import { FormFieldKey, type FormValues } from "../model/Form";

const defaultValues: FormValues = {
  [FormFieldKey.articleId]: "",
};

type UseFormArgs = {
  onSubmit: (formData: FormValues) => Promise<void> | void;
};

export const useForm = ({ onSubmit }: UseFormArgs) =>
  useTanStackForm({
    defaultValues,
    canSubmitWhenInvalid: true,
    validators: { onSubmit: formSchema },
    onSubmit: ({ value }) => onSubmit(value),
  });
