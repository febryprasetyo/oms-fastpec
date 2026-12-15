import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/services/store";
import { rabService, type RabListOptions } from "@/services/api/rab";
import type { RabMasterItemPayload, RabPayload } from "@/types/rab";

export const useRabAuth = () => {
  const user = useAuthStore((state) => state?.user);
  const userData = user?.user_data as { id?: number; user_id?: number; fullname?: string; username?: string; role_id?: string; role_name?: string } | undefined;
  const token = user?.token?.access_token || "";
  const role = userData?.role_id || (userData?.role_name === "Admin" ? "adm" : userData?.role_name === "Engineering" ? "eng" : "usr");
  return { token, role, isAdmin: role === "adm", userName: userData?.fullname || userData?.username || "Petugas" };
};

export const useRabs = (options: RabListOptions) => {
  const { token } = useRabAuth();
  return useQuery({
    queryKey: ["rabs", options],
    queryFn: () => rabService.getRabs(token, options),
    enabled: !!token,
  });
};

export const useRab = (id: string) => {
  const { token } = useRabAuth();
  return useQuery({
    queryKey: ["rab", id],
    queryFn: () => rabService.getRab(id, token),
    enabled: !!id && !!token,
  });
};

export const useRabMasterItems = (params: { search?: string; category?: string; active?: boolean } = {}) => {
  const { token } = useRabAuth();
  return useQuery({
    queryKey: ["rab-master-items", params],
    queryFn: () => rabService.getMasterItems(token, params),
    enabled: !!token,
  });
};

const useRabMutation = <TVars, TResult>(fn: (vars: TVars, token: string) => Promise<TResult>, invalidate: string[][]) => {
  const { token } = useRabAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: TVars) => fn(vars, token),
    onSuccess: () => Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
  });
};

export const useCreateRab = () => useRabMutation((payload: RabPayload, token) => rabService.createRab(payload, token), [["rabs"]]);

export const useUpdateRab = () =>
  useRabMutation(({ id, payload }: { id: string; payload: RabPayload }, token) => rabService.updateRab(id, payload, token), [["rabs"], ["rab"]]);

export const useDeleteRab = () => useRabMutation((id: string, token) => rabService.deleteRab(id, token), [["rabs"]]);

export const useSubmitRab = () => useRabMutation((id: string, token) => rabService.submitRab(id, token), [["rabs"], ["rab"]]);

export const useApproveRab = () => useRabMutation((id: string, token) => rabService.approveRab(id, token), [["rabs"], ["rab"]]);

export const useRejectRab = () =>
  useRabMutation(({ id, note }: { id: string; note: string }, token) => rabService.rejectRab(id, note, token), [["rabs"], ["rab"]]);

export const useDuplicateRab = () => useRabMutation((id: string, token) => rabService.duplicateRab(id, token), [["rabs"]]);

export const useCreateRabMasterItem = () =>
  useRabMutation((payload: RabMasterItemPayload, token) => rabService.createMasterItem(payload, token), [["rab-master-items"]]);

export const useUpdateRabMasterItem = () =>
  useRabMutation(
    ({ id, payload }: { id: number; payload: Partial<RabMasterItemPayload> }, token) => rabService.updateMasterItem(id, payload, token),
    [["rab-master-items"]],
  );

export const useDeleteRabMasterItem = () =>
  useRabMutation((id: number, token) => rabService.deleteMasterItem(id, token), [["rab-master-items"]]);
