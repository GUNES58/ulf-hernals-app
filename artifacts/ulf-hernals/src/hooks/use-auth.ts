import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  getMe, 
  login, 
  logout, 
  register,
  getGetMeQueryKey
} from "@workspace/api-client-react";
import type { LoginBody, RegisterBody } from "@workspace/api-client-react/src/generated/api.schemas";

export function useAuth() {
  const queryClient = useQueryClient();

  const { data: user, isLoading, isError } = useQuery({
    queryKey: getGetMeQueryKey(),
    queryFn: () => getMe(),
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const loginMutation = useMutation({
    mutationFn: (data: LoginBody) => login(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    },
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterBody) => register(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: () => logout(),
    onSuccess: () => {
      queryClient.setQueryData(getGetMeQueryKey(), null);
      queryClient.clear();
      window.location.href = "/login";
    },
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user && !isError,
    isAdmin: user?.isAdmin ?? false,
    login: loginMutation,
    register: registerMutation,
    logout: logoutMutation,
  };
}
