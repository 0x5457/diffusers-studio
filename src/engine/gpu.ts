export interface GpuInfo {
  /** navigator.gpu exists (secure context + WebGPU-enabled browser). */
  webgpu: boolean;
  /** requestAdapter() returned an adapter. */
  adapterAvailable: boolean;
  vendor: string;
  architecture: string;
  device: string;
  description: string;
  isFallback: boolean;
  shaderF16: boolean;
  features: string[];
  maxBufferSize: number;
  maxStorageBufferBindingSize: number;
  /** Why WebGPU is unusable, when it is. */
  reason?: string;
}

const VENDOR_NAMES: Record<string, string> = {
  nvidia: "NVIDIA",
  amd: "AMD",
  intel: "Intel",
  apple: "Apple",
  qualcomm: "Qualcomm",
  arm: "ARM",
  google: "Google",
  "microsoft": "Microsoft",
  imagination: "Imagination",
  mesa: "Mesa",
  broadcom: "Broadcom",
};

const ARCH_NAMES: Record<string, string> = {
  lovelace: "Lovelace",
  ada: "Ada",
  ampere: "Ampere",
  turing: "Turing",
  pascal: "Pascal",
  blackwell: "Blackwell",
  "rdna-3": "RDNA 3",
  "rdna-2": "RDNA 2",
  rdna: "RDNA",
  "gcn-5": "GCN 5",
  "gcn-4": "GCN 4",
  "gen-12lp": "Xe",
  "gen-11lp": "Iris Xe",
  "xe-hpg": "Xe HPG",
  "xe-2lpg": "Xe 2",
  arc: "Arc",
  "apple-m1": "M1",
  "apple-m2": "M2",
  "apple-m3": "M3",
  "apple-m4": "M4",
  swiftshader: "SwiftShader",
  llvmpipe: "llvmpipe",
};

export function prettyVendor(vendor: string): string {
  const key = vendor.trim().toLowerCase();
  if (!key) return "";
  return VENDOR_NAMES[key] ?? vendor;
}

export function prettyArchitecture(arch: string): string {
  const key = arch.trim().toLowerCase();
  if (!key) return "";
  return ARCH_NAMES[key] ?? arch;
}

export function gpuHeadline(info: GpuInfo | null): string {
  if (!info) return "Detecting GPU…";
  if (!info.webgpu) return "WebGPU unavailable";
  if (!info.adapterAvailable) return "No WebGPU adapter";
  const vendor = prettyVendor(info.vendor);
  const arch = prettyArchitecture(info.architecture);
  const parts = [vendor, arch].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  return info.description || info.device || (info.isFallback ? "Software adapter" : "WebGPU adapter");
}

let cached: Promise<GpuInfo> | null = null;

export function detectGpu(): Promise<GpuInfo> {
  cached ??= probe();
  return cached;
}


async function probe(): Promise<GpuInfo> {
  const empty: GpuInfo = {
    webgpu: false,
    adapterAvailable: false,
    vendor: "",
    architecture: "",
    device: "",
    description: "",
    isFallback: false,
    shaderF16: false,
    features: [],
    maxBufferSize: 0,
    maxStorageBufferBindingSize: 0,
  };
  if (typeof navigator === "undefined" || !("gpu" in navigator) || !navigator.gpu) {
    return {
      ...empty,
      reason: "This browser does not expose WebGPU. Use a recent Chrome or Edge on desktop, served over HTTPS or localhost.",
    };
  }
  try {
    let adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) adapter = await navigator.gpu.requestAdapter();
    if (!adapter) {
      return {
        ...empty,
        webgpu: true,
        reason: "WebGPU is present but no graphics adapter could be acquired. A hardware GPU or software WebGPU driver is required.",
      };
    }
    const legacy = adapter as unknown as { requestAdapterInfo?: () => Promise<Record<string, string>> };
    let raw: Record<string, string> = {};
    const info = (adapter as unknown as { info?: Record<string, string> }).info;
    if (info) raw = info;
    else if (typeof legacy.requestAdapterInfo === "function") raw = await legacy.requestAdapterInfo().catch(() => ({}));
    const features = Array.from(adapter.features as unknown as Iterable<string>);
    const limits = adapter.limits as unknown as { maxBufferSize: number; maxStorageBufferBindingSize: number };
    const isFallback = Boolean((adapter as unknown as { isFallbackAdapter?: boolean }).isFallbackAdapter || raw.architecture === "swiftshader" || raw.architecture === "llvmpipe");
    return {
      webgpu: true,
      adapterAvailable: true,
      vendor: raw.vendor ?? "",
      architecture: raw.architecture ?? "",
      device: raw.device ?? "",
      description: raw.description ?? "",
      isFallback,
      shaderF16: features.includes("shader-f16"),
      features,
      maxBufferSize: limits.maxBufferSize ?? 0,
      maxStorageBufferBindingSize: limits.maxStorageBufferBindingSize ?? 0,
      ...(isFallback
        ? { reason: "Only a software WebGPU adapter was found. Models will be extremely slow or fail to fit; enable hardware acceleration." }
        : {}),
    };
  } catch (error) {
    return {
      ...empty,
      webgpu: true,
      reason: `Could not query WebGPU: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}
