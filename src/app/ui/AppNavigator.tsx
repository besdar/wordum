import {NavigationContainer} from '@react-navigation/native';
import React from 'react';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {useAppTheme} from '../../shared/ui/theme';

export const AppNavigator = ({children}: {children: React.ReactNode}) => {
  const theme = useAppTheme();

  return (
    <GestureHandlerRootView>
      <NavigationContainer theme={theme}>{children}</NavigationContainer>
    </GestureHandlerRootView>
  );
};
