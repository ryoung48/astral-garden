import { pack, type Job } from "./pack"

self.onmessage = ({ data }: MessageEvent<Job>) => {
	const result = pack(data)
	self.postMessage(result, { transfer: [result.offset.buffer, result.rows.buffer, result.systems.buffer] as ArrayBuffer[] })
}
