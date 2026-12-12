export interface Device {
  id: string;
  name: string;
  url: string;
}

export interface ServiceLink {
  id: string;
  name: string;
  url: string;
  kind: "web" | "admin" | "docs" | "monitoring" | "other";
  open_mode: "window" | "tab" | "external";
}

export interface ServiceSummary {
  id: string;
  name: string;
  description: string;
  tags: string[];
  links?: ServiceLink[];
}

export interface CoreCommands {
  status: string;
  start: string;
  stop: string;
  restart: string;
}

export interface CustomScript {
  id: string;
  name: string;
  type: string;
  file: string;
  timeout: number;
}

export interface ServiceDetail {
  id: string;
  name: string;
  description: string;
  tags: string[];
  core_commands: CoreCommands;
  custom_scripts: CustomScript[];
  info_file_path: string;
  info_file_exists: boolean;
  status: "running" | "stopped" | "unknown" | string;
  status_stdout: string;
  status_stderr: string;
  status_exit_code: number;
  links?: ServiceLink[];
}


export interface ServiceFile {
  path: string;
  name: string;
  extension: string;
  size: number;
}

export interface JobResponse {
  job_id: string;
  service_id: string;
  script_id: string;
  status: "running" | "completed" | "failed";
  exit_code: number;
  stdout: string;
  stderr: string;
}
