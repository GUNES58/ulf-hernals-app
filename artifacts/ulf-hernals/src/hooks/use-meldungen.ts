import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  listMeldungen, 
  createMeldung, 
  updateMeldung, 
  deleteMeldung,
  uploadFoto,
  getListMeldungenQueryKey
} from "@workspace/api-client-react";
import type { 
  ListMeldungenParams, 
  CreateMeldungBody, 
  UpdateMeldungBody
} from "@workspace/api-client-react/src/generated/api.schemas";

export function useMeldungen(params?: ListMeldungenParams) {
  return useQuery({
    queryKey: getListMeldungenQueryKey(params),
    queryFn: () => listMeldungen(params),
  });
}

export function useCreateMeldung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMeldungBody) => createMeldung(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getListMeldungenQueryKey() });
    },
  });
}

export function useUpdateMeldung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateMeldungBody }) => updateMeldung(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getListMeldungenQueryKey() });
    },
  });
}

export function useDeleteMeldung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteMeldung(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getListMeldungenQueryKey() });
    },
  });
}

export function useUploadFoto() {
  return useMutation({
    mutationFn: (data: { foto: File }) => uploadFoto({ foto: data.foto as Blob }),
  });
}
