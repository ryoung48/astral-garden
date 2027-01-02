import { create, globals } from "webgpu"
import { GENERATOR } from "@/model/system/generator"

Object.assign(globalThis, globals)
const gpu = create([])

export async function device(): Promise<GPUDevice> {
	const adapter = await gpu.requestAdapter()
	if (!adapter) throw new Error("no GPU")
	const { maxStorageBufferBindingSize, maxBufferSize } = adapter.limits
	return adapter.requestDevice({ requiredLimits: { maxStorageBufferBindingSize, maxBufferSize } })
}
export const generator = device().then(GENERATOR.create)
