export interface ProductResponse {
  barcode: string
  name: string
  food_type: string | null
}

export async function getProduct(barcode: string): Promise<ProductResponse> {
  // Mock response until US-3.2-T-5 connects the real endpoint
  if (barcode === '999999999999' || barcode.startsWith('404')) {
    const error = new Error('Product not found') as Error & { status?: number }
    error.status = 404
    throw error
  }

  return {
    barcode,
    name: `Sample Product ${barcode.slice(-4)}`,
    food_type: 'other',
  }
}
