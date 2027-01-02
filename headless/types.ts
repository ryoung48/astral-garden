export type Task<Job, Result> = {
	jobs: (args: Record<string, string>) => Job[]
	run: (job: Job) => Result | Promise<Result>
	report: (results: Result[]) => string
}
