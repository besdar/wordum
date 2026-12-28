jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => ({
  __esModule: true,
  default: () => null,
}));

// The React Native Jest preset does not yet provide a working Switch host in 0.89.
jest.mock('react-native/Libraries/Components/Switch/Switch', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: (props: object) =>
      React.createElement('Switch', {
        accessible: true,
        accessibilityRole: 'switch',
        ...props,
      }),
  };
});
