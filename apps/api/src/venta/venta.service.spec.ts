import { dedupeSellableDocs } from './venta.service';

type Doc = Parameters<typeof dedupeSellableDocs>[0][number];

function doc(
  fuente: string,
  sku: string,
  nombre: string,
  extra: Partial<NonNullable<Doc['datosCrudos']>> = {},
): Doc {
  return {
    fuente,
    categoriaScrape: 'xvr',
    datosCrudos: {
      sku,
      nombre,
      stockCantidad: 1,
      enStock: true,
      precioOferta: 100,
      precioRegular: 120,
      ...extra,
    },
  };
}

describe('dedupeSellableDocs', () => {
  it('deja una sola ficha por SKU entre tiendas (gana la con nombre legible)', () => {
    const docs = [
      doc('dahubolivia', 'DH-XVR5104HS-I3', 'DH-XVR5104HS-I3', {
        precioOferta: 90,
      }),
      doc('dicabolivia', 'DH-XVR5104HS-I3', 'GRABADOR PENTAHIBRIDO DE 4CH', {
        precioOferta: 110,
      }),
    ];
    const result = dedupeSellableDocs(docs);
    expect(result).toHaveLength(1);
    expect(result[0].fuente).toBe('dicabolivia');
  });

  it('con igual stock y nombre, gana el menor precio', () => {
    const docs = [
      doc('dicabolivia', 'HAC-HFW1500CLN-IL-A-28-S2', 'CAMARA BALA 5MP', {
        precioOferta: 400,
      }),
      doc('dahubolivia', 'hac-hfw1500cln-il-a-28-s2', 'CAMARA BALA 5MP', {
        precioOferta: 392,
      }),
    ];
    const result = dedupeSellableDocs(docs);
    expect(result).toHaveLength(1);
    expect(result[0].fuente).toBe('dahubolivia');
  });

  it('prefiere la ficha con stock aunque tenga peor nombre', () => {
    const docs = [
      doc('dicabolivia', 'DH-PFM300', 'FUENTE 12V 2A', {
        stockCantidad: 0,
        enStock: false,
        precioOferta: 40,
      }),
      doc('dahubolivia', 'DH-PFM300', 'DH-PFM300', {
        stockCantidad: 5,
        precioOferta: 50,
      }),
    ];
    const result = dedupeSellableDocs(docs);
    expect(result).toHaveLength(1);
    expect(result[0].fuente).toBe('dahubolivia');
  });

  it('no agrupa SKUs cortos o solo numéricos (códigos internos de tienda)', () => {
    const docs = [
      doc('dicabolivia', '0165', 'DHI-XVR5216AN-S2'),
      doc('dahubolivia', '0165', 'Otro equipo distinto'),
      doc('dicabolivia', '', 'Sin SKU'),
      doc('dahubolivia', '', 'Tampoco tiene SKU'),
    ];
    expect(dedupeSellableDocs(docs)).toHaveLength(4);
  });

  it('conserva el orden de primera aparición', () => {
    const docs = [
      doc('dahubolivia', 'SKU-AAAA1', 'Producto Uno'),
      doc('dahubolivia', 'SKU-BBBB2', 'Producto Dos'),
      doc('dicabolivia', 'SKU-AAAA1', 'Producto Uno'),
    ];
    const result = dedupeSellableDocs(docs);
    expect(result.map((d) => d.datosCrudos?.sku)).toEqual([
      'SKU-AAAA1',
      'SKU-BBBB2',
    ]);
  });
});
