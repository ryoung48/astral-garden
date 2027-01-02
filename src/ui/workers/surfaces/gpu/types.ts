export type Uniform = number | boolean | Int32Array | Uint32Array | Float32Array

export type Program = { handle: WebGLProgram; uniforms: Map<string, { at: WebGLUniformLocation; type: number }> }

export type Target = { frame: WebGLFramebuffer; texture: WebGLTexture; width: number; height: number }

export type TargetParams = { width: number; height: number; picture: boolean }

export type RunParams = { program: Program; uniforms: Record<string, Uniform>; target: Target | null; width: number; height: number }

export type Parallel = { COMPLETION_STATUS_KHR: number } | null

export type Gpu = {
	canvas: OffscreenCanvas
	compile: (vertex: string, fragment: string) => Promise<Program>
	target: (width: number, height: number) => Target
	picture: (width: number, height: number) => Target
	release: (target: Target) => void
	run: (params: RunParams) => void
	runInSlices: (params: RunParams) => Promise<void>
	bind: (target: Target, unit?: number) => void
	read: (target: Target) => Promise<Float32Array>
}
