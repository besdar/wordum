import {NativeEventEmitter} from 'react-native';

export enum EVENT_TYPE {
  TRAINING_FINISHED = 'TRAINING_FINISHED',
}

export const eventBus = new NativeEventEmitter<{
  [EVENT_TYPE.TRAINING_FINISHED]: [];
}>();
