import type * as Three from 'three';
import type {DRACOLoader} from 'three/examples/jsm/loaders/DRACOLoader';
import type {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader';
import type {SkeletonUtils} from 'three/examples/jsm/utils/SkeletonUtils';
declare global {
  interface Window {
    THREE: typeof Three & {DRACOLoader:typeof DRACOLoader;GLTFLoader:typeof GLTFLoader;SkeletonUtils:typeof SkeletonUtils};
  }
}
