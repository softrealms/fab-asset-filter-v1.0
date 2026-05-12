const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    mode: isProduction ? 'production' : 'development',
    devtool: isProduction ? false : 'inline-source-map',
    
    entry: {
      'background/background': './src/background/background.ts',
      'popup/popup': './src/popup/popup.ts',
      'content/content': './src/content/content.ts',
    },
    
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      clean: true,
    },
    
    resolve: {
      extensions: ['.ts', '.js'],
    },
    
    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
      ],
    },
    
    plugins: [
      new CopyPlugin({
        patterns: [
          // Copy manifest to root (alongside dist folder)
          { from: 'manifest.json', to: path.resolve(__dirname, 'manifest.json') },
          // Copy popup HTML and CSS to dist/popup
          { from: 'src/popup/popup.html', to: 'popup/popup.html' },
          { from: 'src/popup/popup.css', to: 'popup/popup.css' },
          // Copy icons to root icons folder
          { from: 'icons', to: path.resolve(__dirname, 'icons'), noErrorOnMissing: true },
        ],
      }),
    ],
    
    optimization: {
      minimize: isProduction,
    },
  };
};
