import type { Gpu, Parallel, Program, RunParams, Target, TargetParams } from "@/ui/workers/surfaces/gpu/types"

const SLICE_PIXELS = 48_000
const POLL_MS = 4

const _pause = () => new Promise((resolve) => setTimeout(resolve, POLL_MS))

async function _finish(gl: WebGL2RenderingContext): Promise<void> {
	const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)!
	gl.flush()
	while (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && !gl.isContextLost()) await _pause()
	gl.deleteSync(fence)
}

function _compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
	const shader = gl.createShader(type)!
	gl.shaderSource(shader, source)
	gl.compileShader(shader)
	return shader
}

async function _program(gl: WebGL2RenderingContext, vertex: string, fragment: string): Promise<Program> {
	const parallel: Parallel = gl.getExtension("KHR_parallel_shader_compile")
	const handle = gl.createProgram()
	const shaders = [_compile(gl, gl.VERTEX_SHADER, vertex), _compile(gl, gl.FRAGMENT_SHADER, fragment)]
	for (const shader of shaders) gl.attachShader(handle, shader)
	gl.linkProgram(handle)
	gl.flush()
	while (parallel && !gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await _pause()
	if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
		throw new Error(`surface shader: ${gl.getProgramInfoLog(handle)} ${shaders.map((shader) => gl.getShaderInfoLog(shader)).join(" ")}`)
	}
	for (const shader of shaders) gl.deleteShader(shader)
	const uniforms: Program["uniforms"] = new Map()
	for (let index = 0; index < gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); index++) {
		const { name, type } = gl.getActiveUniform(handle, index)!
		uniforms.set(name.replace("[0]", ""), { at: gl.getUniformLocation(handle, name)!, type })
	}
	return { handle, uniforms }
}

function _target(gl: WebGL2RenderingContext, { width, height, picture }: TargetParams): Target {
	const frame = gl.createFramebuffer()
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
	const texture = gl.createTexture()
	gl.bindTexture(gl.TEXTURE_2D, texture)
	gl.texStorage2D(gl.TEXTURE_2D, 1, picture ? gl.RGBA8 : gl.RGBA32UI, width, height)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, picture ? gl.LINEAR : gl.NEAREST)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, picture ? gl.LINEAR : gl.NEAREST)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
	gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
	return { frame, texture, width, height }
}

function _prepare(gl: WebGL2RenderingContext, { program, uniforms, target, width, height }: RunParams): void {
	gl.bindFramebuffer(gl.FRAMEBUFFER, target?.frame ?? null)
	gl.viewport(0, 0, width, height)
	gl.useProgram(program.handle)
	for (const [name, { at, type }] of program.uniforms) {
		const value = uniforms[name]
		if (value === undefined) throw new Error(`surface shader: ${name} is missing`)
		if (type === gl.FLOAT) gl.uniform1f(at, value as number)
		else if (type === gl.UNSIGNED_INT) gl.uniform1ui(at, value as number)
		else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value as Float32Array)
		else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value as Float32Array)
		else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(at, false, value as Float32Array)
		else gl.uniform1i(at, Number(value))
	}
}

function _run(gl: WebGL2RenderingContext, params: RunParams): void {
	_prepare(gl, params)
	gl.drawArrays(gl.TRIANGLES, 0, 3)
}

async function _runInSlices(gl: WebGL2RenderingContext, params: RunParams): Promise<void> {
	const { width, height } = params
	const rows = Math.max(1, Math.floor(SLICE_PIXELS / width))
	_prepare(gl, params)
	gl.enable(gl.SCISSOR_TEST)
	for (let row = 0; row < height; row += rows) {
		gl.scissor(0, row, width, rows)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
		await _finish(gl)
	}
	gl.disable(gl.SCISSOR_TEST)
}

async function _read(gl: WebGL2RenderingContext, { frame, width, height }: Target): Promise<Float32Array> {
	const values = new Float32Array(width * height * 4)
	const buffer = gl.createBuffer()
	gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
	gl.readBuffer(gl.COLOR_ATTACHMENT0)
	gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
	gl.bufferData(gl.PIXEL_PACK_BUFFER, values.byteLength, gl.STREAM_READ)
	gl.readPixels(0, 0, width, height, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0)
	await _finish(gl)
	gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, values)
	gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
	gl.deleteBuffer(buffer)
	return values
}

function create(): Gpu {
	const canvas = new OffscreenCanvas(1, 1)
	const gl = canvas.getContext("webgl2", { antialias: false, depth: false })
	if (!gl) throw new Error("planets need WebGL 2")
	gl.disable(gl.DITHER)
	return {
		canvas,
		compile: (vertex, fragment) => _program(gl, vertex, fragment),
		target: (width, height) => _target(gl, { width, height, picture: false }),
		picture: (width, height) => _target(gl, { width, height, picture: true }),
		release: ({ frame, texture }) => {
			gl.deleteFramebuffer(frame)
			gl.deleteTexture(texture)
		},
		run: (params) => _run(gl, params),
		runInSlices: (params) => _runInSlices(gl, params),
		bind: ({ texture }, unit = 0) => {
			gl.activeTexture(gl.TEXTURE0 + unit)
			gl.bindTexture(gl.TEXTURE_2D, texture)
			gl.activeTexture(gl.TEXTURE0)
		},
		read: (target) => _read(gl, target),
	}
}

export const GPU = { create }
