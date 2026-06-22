import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../index';

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  primaryColor: string;
  secondaryColor: string | null;
  accentColor: string | null;
  description: string | null;
  address: string | null;
  phone: string | null;
  openingHours: string | null;
  isOpen: boolean;
  nextOpenLabel: string | null;
  hoursLabel: string | null;
  deliveryFee: number;
  minOrderValue: number;
  estimatedDeliveryTime: string | null;
  businessHours?: Record<string, { open: boolean; openTime: string; closeTime: string }> | null;
  orderModes?: {
    delivery: boolean;
    pickup: boolean;
    dine_in: boolean;
  } | null;
  plan?: {
    name: string;
    modules?: Array<{ key: string; name: string }>;
  } | null;
}

interface TenantState {
  tenant: Tenant | null;
  selectedUnitId: string | null;
}

const initialState: TenantState = {
  tenant: null,
  selectedUnitId: null,
};

const tenantSlice = createSlice({
  name: 'tenant',
  initialState,
  reducers: {
    setTenant(state, action: PayloadAction<Tenant>) {
      state.tenant = action.payload;
    },
    clearTenant(state) {
      state.tenant = null;
    },
    setSelectedUnitId(state, action: PayloadAction<string | null>) {
      state.selectedUnitId = action.payload;
    },
  },
});

export const selectTenant = (state: RootState) => state.tenant.tenant;
export const selectHasModule = (state: RootState, key: string) => {
  const tenant = state.tenant.tenant;
  if (!tenant?.plan?.modules) return false;
  return tenant.plan.modules.some((m) => m.key === key);
};

export const selectSelectedUnitId = (state: RootState) => state.tenant.selectedUnitId;

export const { setTenant, clearTenant, setSelectedUnitId } = tenantSlice.actions;
export default tenantSlice.reducer;
