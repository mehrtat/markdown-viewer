// Where each bundled font file of src/fonts.js comes from in node_modules, and which licence
// file ships with it. Only fonts under free licences (OFL, Apache 2.0, public domain) are listed.

export const FONT_SOURCES = {
  vazirmatn: {
    pkg: 'vazirmatn',
    license: 'OFL-1.1',
    licenseFile: ['vazirmatn', 'OFL.txt'],
    files: { 'Vazirmatn-Variable.woff2': ['vazirmatn', 'fonts', 'webfonts', 'Vazirmatn[wght].woff2'] },
  },
  sahel: {
    pkg: 'sahel-font',
    license: 'OFL-1.1',
    licenseFile: ['sahel-font', 'LICENSE'],
    files: {
      'Sahel-Regular.woff2': ['sahel-font', 'dist', 'Sahel.woff2'],
      'Sahel-Bold.woff2': ['sahel-font', 'dist', 'Sahel-Bold.woff2'],
    },
  },
  samim: {
    pkg: 'samim-font',
    license: 'OFL-1.1 (glyphs from Open Sans: Apache-2.0)',
    licenseFile: ['samim-font', 'LICENSE'],
    files: {
      'Samim-Regular.woff2': ['samim-font', 'dist', 'Samim.woff2'],
      'Samim-Bold.woff2': ['samim-font', 'dist', 'Samim-Bold.woff2'],
    },
  },
  shabnam: {
    pkg: 'shabnam-font',
    license: 'OFL-1.1 (glyphs from Roboto: Apache-2.0)',
    licenseFile: ['shabnam-font', 'LICENSE'],
    files: {
      'Shabnam-Regular.woff2': ['shabnam-font', 'dist', 'Shabnam.woff2'],
      'Shabnam-Bold.woff2': ['shabnam-font', 'dist', 'Shabnam-Bold.woff2'],
    },
  },
  tanha: {
    pkg: 'tanha-font',
    license: 'public domain changes; Roboto glyphs Apache-2.0; DejaVu/Bitstream Vera licence',
    licenseFile: ['tanha-font', 'LICENSE'],
    files: { 'Tanha-Regular.woff2': ['tanha-font', 'dist', 'Tanha.woff2'] },
  },
  estedad: {
    pkg: '@fontsource/estedad',
    license: 'OFL-1.1',
    licenseFile: ['@fontsource', 'estedad', 'LICENSE'],
    files: {
      'Estedad-Regular.woff2': ['@fontsource', 'estedad', 'files', 'estedad-arabic-400-normal.woff2'],
      'Estedad-Bold.woff2': ['@fontsource', 'estedad', 'files', 'estedad-arabic-700-normal.woff2'],
    },
  },
  'noto-naskh-arabic': {
    pkg: '@fontsource/noto-naskh-arabic',
    license: 'OFL-1.1',
    licenseFile: ['@fontsource', 'noto-naskh-arabic', 'LICENSE'],
    files: {
      'NotoNaskhArabic-Regular.woff2': ['@fontsource', 'noto-naskh-arabic', 'files', 'noto-naskh-arabic-arabic-400-normal.woff2'],
      'NotoNaskhArabic-Bold.woff2': ['@fontsource', 'noto-naskh-arabic', 'files', 'noto-naskh-arabic-arabic-700-normal.woff2'],
    },
  },
  'noto-sans-arabic': {
    pkg: '@fontsource/noto-sans-arabic',
    license: 'OFL-1.1',
    licenseFile: ['@fontsource', 'noto-sans-arabic', 'LICENSE'],
    files: {
      'NotoSansArabic-Regular.woff2': ['@fontsource', 'noto-sans-arabic', 'files', 'noto-sans-arabic-arabic-400-normal.woff2'],
      'NotoSansArabic-Bold.woff2': ['@fontsource', 'noto-sans-arabic', 'files', 'noto-sans-arabic-arabic-700-normal.woff2'],
    },
  },
};
