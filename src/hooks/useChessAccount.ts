import { useAppContext } from '../context/AppContext';

export function useChessAccount() {
  const {
    connectedUsername,
    savedAccounts,
    accountData,
    performance,
    isLoading,
    isRefreshing,
    isFromCache,
    lastSyncedAt,
    error,
    connectAccount,
    refreshAccount,
    disconnectAccount,
    forgetSavedAccount,
    clearError,
  } = useAppContext();

  return {
    connectedUsername,
    savedAccounts,
    accountData,
    performance,
    isLoading,
    isRefreshing,
    isFromCache,
    lastSyncedAt,
    error,
    connectAccount,
    refreshAccount,
    disconnectAccount,
    forgetSavedAccount,
    clearError,
  };
}
