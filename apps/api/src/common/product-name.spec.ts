import { isCodeOnlyName, nombrePresentable } from './product-name';

describe('isCodeOnlyName', () => {
  it('detecta nombre igual al SKU', () => {
    expect(isCodeOnlyName('DH-XVR5104HS-I3', 'DH-XVR5104HS-I3')).toBe(true);
  });

  it('detecta modelo sin espacios aunque difiera del SKU', () => {
    expect(isCodeOnlyName('DHI-XVR5216AN-S2', '0165')).toBe(true);
  });

  it('no marca nombres con palabras como código', () => {
    expect(isCodeOnlyName('Grabador de 4 canales DVR', 'DS-7204')).toBe(false);
    expect(isCodeOnlyName('Cámara IP BM200', 'BM200')).toBe(false);
  });

  it('nombre vacío cuenta como falta de nombre', () => {
    expect(isCodeOnlyName('', 'SKU1')).toBe(true);
    expect(isCodeOnlyName(null)).toBe(true);
  });
});

describe('nombrePresentable', () => {
  it('compone marca + descripción + código cuando el nombre es solo el modelo', () => {
    expect(
      nombrePresentable({
        nombre: 'DH-XVR5104HS-I3',
        sku: 'DH-XVR5104HS-I3',
        marca: 'dahua',
        categoriaScrape: 'xvr',
        descripcionCorta:
          'GRABADOR PENTAHIBRIDO DE 4CH *WIZSENSE *4M-N/1080P *H.265+',
      }),
    ).toBe('Dahua Grabador Pentahibrido De 4ch DH-XVR5104HS-I3');
  });

  it('sin descripción usa la categoría legible', () => {
    expect(
      nombrePresentable({
        nombre: 'DH-XVR5108HS-I3',
        sku: 'DH-XVR5108HS-I3',
        marca: 'dahua',
        categoriaScrape: 'xvr',
        descripcionCorta: '',
      }),
    ).toBe('Dahua Grabador XVR DH-XVR5108HS-I3');
  });

  it('descarta SKUs internos cortos y corta la descripción en "Código:"', () => {
    expect(
      nombrePresentable({
        nombre: 'DHI-XVR5216AN-S2',
        sku: '0165',
        marca: 'dahua',
        categoriaScrape: 'xvr',
        descripcionCorta:
          'Grabadores XVR Penta híbridos Código: DHI-XVR5216AN-S2 GRABADOR 16 CANALES',
      }),
    ).toBe('Dahua Grabadores XVR Penta híbridos DHI-XVR5216AN-S2');
  });

  it('deja intacto un nombre ya legible', () => {
    expect(
      nombrePresentable({
        nombre: 'Grabador de 4 canales DVRootv',
        sku: 'DS-7204',
        marca: 'hikvision',
        categoriaScrape: 'xvr',
        descripcionCorta: 'otra cosa',
      }),
    ).toBe('Grabador de 4 canales DVRootv');
  });
});
