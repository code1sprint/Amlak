"use client";

import { create } from "zustand";
import type { AmlakFeatureFlag, LicenseStatusSnapshot } from "@/types/license";
import * as licenseService from "@/services/license-service";
import {
  hasLicenseFeature,
  isSubscriptionReadOnlyOrSuspended,
} from "@/lib/license-helpers";

interface LicenseState {
  status: LicenseStatusSnapshot | null;
  loaded: boolean;
  loading: boolean;
  fetchStatus: () => Promise<void>;
  refreshStatus: () => Promise<LicenseStatusSnapshot | null>;
  hasFeature: (flag: AmlakFeatureFlag | string) => boolean;
  isReadOnly: () => boolean;
  reset: () => void;
}

export const useLicenseStore = create<LicenseState>((set, get) => ({
  status: null,
  loaded: false,
  loading: false,

  fetchStatus: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const snap = await licenseService.getLicenseStatus();
      set({ status: snap, loaded: true, loading: false });
    } catch {
      set({ loading: false, loaded: true });
    }
  },

  refreshStatus: async () => {
    set({ loading: true });
    try {
      const snap = await licenseService.refreshLicenseStatus();
      set({ status: snap, loaded: true, loading: false });
      return snap;
    } catch (err) {
      set({ loading: false });
      throw err;
    }
  },

  hasFeature: (flag) => hasLicenseFeature(get().status, flag),

  isReadOnly: () => isSubscriptionReadOnlyOrSuspended(get().status),

  reset: () => set({ status: null, loaded: false, loading: false }),
}));
