import {stripTypeScriptTypes} from 'node:module';
export function browserModule(filename, bytes) {
  return /\.tsx?$/.test(filename) ? stripTypeScriptTypes(bytes.toString('utf8')) : bytes;
}
