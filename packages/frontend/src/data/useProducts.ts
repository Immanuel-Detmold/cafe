import { queryClient } from '@/App'
import { type Variation } from '@/lib/customTypes'
import { supabase } from '@/services/supabase'
import { Database } from '@/services/supabase.types'
import { useMutation, useQuery } from '@tanstack/react-query'
import { v4 as uuidv4 } from 'uuid'

import { saveUserAction } from './useUserActions.tsx'

export type Product = Database['public']['Tables']['Products']['Row']

export const useProductsQuery = ({
  searchTerm,
  ascending,
  categories,
  advertisement,
  only_advertisement_screen,
  paused,
  show_on_menu,
}: {
  searchTerm: string
  ascending?: boolean
  categories?: string[]
  advertisement?: boolean
  only_advertisement_screen?: boolean
  paused?: boolean
  show_on_menu?: boolean
}) => {
  return useQuery({
    queryKey: [
      'products',
      searchTerm,
      ascending,
      categories,
      advertisement,
      only_advertisement_screen,
      paused,
      show_on_menu,
    ],
    queryFn: async () => {
      let query = supabase
        .from('Products')
        .select()
        .eq('deleted', false)
        .order('name', { ascending })
        .ilike('name', `%${searchTerm}%`)

      if (categories && categories.length > 0) {
        query = query.in('category', categories)
      }

      if (advertisement !== undefined) {
        query = query.eq('advertisement', true)
      }

      if (only_advertisement_screen !== undefined) {
        query = query.eq('only_advertisement_screen', only_advertisement_screen)
      }

      if (paused !== undefined) {
        query = query.eq('paused', paused)
      }

      if (show_on_menu !== undefined) {
        query = query.eq('show_on_menu', show_on_menu)
      }

      const { data, error } = await query

      if (error) {
        throw error
      }
      return data
    },
  })
}

export type DeletedProduct = Product & {
  deleted_at: string | null
  deleted_by: string | null
}

// Soft-deleted products for the "Papierkorb" page. Products has no
// deleted_at column, so the delete time/user come from the UserActions log
// ("Delteted Product: …" entries, action = [productRow]). Sorted newest first;
// products deleted before logging existed land at the end.
export const useDeletedProductsQuery = ({
  searchTerm,
}: {
  searchTerm: string
}) =>
  useQuery({
    queryKey: ['products', 'deleted', searchTerm],
    queryFn: async (): Promise<DeletedProduct[]> => {
      const { data: products, error } = await supabase
        .from('Products')
        .select()
        .eq('deleted', true)
        .ilike('name', `%${searchTerm}%`)
        .order('name', { ascending: true })

      if (error) {
        throw error
      }

      // Best effort: a failing log lookup must not hide the trash
      const { data: logs } = await supabase
        .from('UserActions')
        .select('created_at, name, action')
        .like('short_description', 'Delteted Product:%')
        .order('created_at', { ascending: false })

      const deletions = new Map<number, { at: string; by: string | null }>()
      for (const log of logs ?? []) {
        const row = Array.isArray(log.action) ? log.action[0] : null
        const id =
          row && typeof row === 'object' && !Array.isArray(row)
            ? Number(row.id)
            : NaN
        // Logs are newest first: keep the latest deletion per product
        if (!Number.isNaN(id) && !deletions.has(id)) {
          deletions.set(id, { at: log.created_at, by: log.name })
        }
      }

      return products
        .map((p) => ({
          ...p,
          deleted_at: deletions.get(p.id)?.at ?? null,
          deleted_by: deletions.get(p.id)?.by ?? null,
        }))
        .sort((a, b) => (b.deleted_at ?? '').localeCompare(a.deleted_at ?? ''))
    },
  })

// True if the public ProductImages URL still points to an existing file.
const productImageExists = async (url: string) => {
  const marker = '/ProductImages/'
  const index = url.indexOf(marker)
  if (index === -1) return false
  const path = decodeURIComponent(url.slice(index + marker.length))
  const slash = path.lastIndexOf('/')
  const folder = slash === -1 ? '' : path.slice(0, slash)
  const file = path.slice(slash + 1)

  const { data, error } = await supabase.storage
    .from('ProductImages')
    .list(folder, { search: file, limit: 100 })
  if (error) throw error
  return data.some((f) => f.name === file)
}

// Undo the soft delete. Deleting via the UI removes the product's images from
// storage, but products soft-deleted in SQL (e.g. the old waffle variants, see
// LEARNINGS 2026-12-02) still have theirs. So only image URLs whose file still
// exists are kept; the rest are dropped to avoid broken pictures.
export const useRestoreProductMutation = () =>
  useMutation({
    mutationFn: async (product: Product) => {
      const urls = [
        ...new Set(
          [
            product.image,
            ...(product.images ?? []),
            ...((product.options ?? []) as Variation[]).map((o) => o.image),
          ].filter((url): url is string => !!url),
        ),
      ]
      const existing = new Set<string>()
      for (const url of urls) {
        if (await productImageExists(url)) existing.add(url)
      }
      const keep = (url: string | null | undefined) =>
        url && existing.has(url) ? url : null

      const images = (product.images ?? []).filter((url) => existing.has(url))
      const options = ((product.options ?? []) as Variation[]).map(
        (option) => ({ ...option, image: keep(option.image) }),
      )

      const { data, error } = await supabase
        .from('Products')
        .update({
          deleted: false,
          image: keep(product.image),
          images: images.length > 0 ? images : null,
          options,
        })
        .eq('id', product.id)
        .select()
        .single()

      if (error) {
        throw error
      }
      return { product: data, missingImages: urls.length - existing.size }
    },
    onSuccess: async ({ product }) => {
      await queryClient.invalidateQueries({ queryKey: ['products'] })
      await queryClient.invalidateQueries({ queryKey: ['product'] })

      await saveUserAction({
        action: product,
        short_description: `Restored Product: ${product.name}`,
      })
    },
  })

// Get only one Product - Not used in this project
export const useProductQuery = ({ id }: { id: string | undefined }) =>
  useQuery({
    queryKey: ['product', id],
    queryFn: async () => {
      if (id === undefined) {
        return null
      }
      const { data, error } = await supabase
        .from('Products')
        .select()
        .eq('id', parseInt(id))
        .single()

      if (error) {
        throw error
      }
      return data
    },
  })

// Makes soft delete -> set deleted to true
export const useDeleteProductMutation = () =>
  useMutation({
    mutationFn: async (product: Product) => {
      const { data: productData, error } = await supabase
        .from('Products')
        .update({ deleted: true })
        .eq('id', product.id)
        .select()

      if (error) {
        throw error
      }

      // If img exist -> remove from supabase storage
      if (product.image) {
        // Extract ImgID from URL
        const parts = product.image.split('/')
        const imgId = parts[parts.length - 1]
        const { error: removeError } = await supabase.storage
          .from('ProductImages')
          .remove([`${imgId}`])

        if (removeError) {
          throw removeError
        }
      }

      // If Images exist, delete images from storage
      if (product.images) {
        const product_id = product.id.toString()
        // Get images in folder
        const filesData = await supabase.storage
          .from('ProductImages')
          .list(product_id)

        // Delete images one by one in folder
        if (filesData.data) {
          for (const file of filesData.data) {
            const { error } = await supabase.storage
              .from('ProductImages')
              .remove([product_id + '/' + file.name])
            if (error) throw error
          }
        }

        // Delete Folder
        const { error } = await supabase.storage
          .from('ProductImages')
          .remove([product_id])
        if (error) throw error
      }

      return productData
    },
    onSuccess: async (data) => {
      // After the mutation succeeds, invalidate the useProductsQuery
      await queryClient.invalidateQueries({ queryKey: ['products', 'product'] })

      await saveUserAction({
        action: data,
        short_description: `Delteted Product: ${data[0]?.name}`,
      })
    },
  })

type InsertProduct = Database['public']['Tables']['Products']['Insert']

export const useCreateProductMutation = () =>
  useMutation({
    mutationFn: async (newProduct: InsertProduct) => {
      const { data, error } = await supabase
        .from('Products')
        .insert(newProduct)
        .select()
        .single()
      if (error) {
        throw error
      }
      return data
    },
    onSuccess: async (data) => {
      // After the mutation succeeds, invalidate the useProductsQuery
      await queryClient.invalidateQueries({ queryKey: ['products'] })

      await saveUserAction({
        action: data,
        short_description: `Created Product: ${data.name}`,
      })
    },
  })

type UpdateProduct = Database['public']['Tables']['Products']['Update']

export const useUpdateProductMutation = (product_id: number) =>
  useMutation({
    mutationFn: async (updatedProduct: UpdateProduct) => {
      const { data, error } = await supabase
        .from('Products')
        .update(updatedProduct)
        .eq('id', product_id)
        .select()
      if (error) {
        throw error
      }

      return data
    },
    onSuccess: async (data) => {
      // After the mutation succeeds, invalidate the useProductsQuery
      await queryClient.invalidateQueries({ queryKey: ['products'] })

      await saveUserAction({
        action: data,
        short_description: `Edit Product: ${data[0]?.name}`,
      })
    },
  })

// Update Product with id as input to mutation
export const useUpdateProductMutationV2 = () =>
  useMutation({
    mutationFn: async ({
      updatedProduct,
      product_id,
    }: {
      updatedProduct: UpdateProduct
      product_id: number
    }) => {
      const { data, error } = await supabase
        .from('Products')
        .update(updatedProduct)
        .eq('id', product_id)
        .select()

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: async (data) => {
      // After the mutation succeeds, invalidate the useProductsQuery
      await queryClient.invalidateQueries({
        queryKey: ['products', 'product', data[0]?.id],
      })

      await queryClient.refetchQueries({ queryKey: ['products'] })

      await saveUserAction({
        action: data,
        short_description: `Edit Product: ${data[0]?.name}`,
      })
    },
  })

// Get Product images from folder "id"
export const useProductImagesQuery = ({ id }: { id: string | undefined }) =>
  useQuery({
    queryKey: ['productImages', id],
    queryFn: async () => {
      if (id === undefined) {
        return null
      }

      const { data, error } = await supabase.storage
        .from('ProductImages')
        .list(id, {
          limit: 100,
          offset: 0,
          sortBy: { column: 'name', order: 'asc' },
        })

      if (error) {
        throw error
      }
      return data
    },
    enabled: !!id,
  })

// Upload multiple images to folder with "id"
export const useUploadProductImagesMutation = () =>
  useMutation({
    mutationFn: async ({
      product,
      files,
    }: {
      product: Product | null | undefined
      files: File[]
    }) => {
      if (!product) {
        return null
      }
      const urls = []

      // Upload all selected files to Bucket
      for (const file of files) {
        const i_uuidv4 = uuidv4()
        const { data, error } = await supabase.storage
          .from('ProductImages')
          .upload('/' + product.id + '/' + i_uuidv4, file)

        if (error) {
          throw error
        }

        // Get Img Url
        if (data) {
          const { data: urlData } = supabase.storage
            .from('ProductImages')
            .getPublicUrl(product.id + '/' + i_uuidv4)

          urls.push(urlData.publicUrl)
        } else {
          urls.push(i_uuidv4)
        }
      }

      // Update Product with new images

      const new_images = product.images ? product.images.concat(urls) : urls

      const { error } = await supabase
        .from('Products')
        .update({ images: new_images })
        .eq('id', product.id)
        .select()

      if (error) {
        throw error
      }

      return urls
    },
    onSuccess: async () => {
      // After the mutation succeeds, invalidate the useProductImagesQuery
      await queryClient.invalidateQueries({ queryKey: ['productImages'] })
    },
  })

export const useUpdateProductStockMutation = () =>
  useMutation({
    mutationFn: async ({
      product_id,
      newStock,
    }: {
      product_id: number
      newStock: number
    }) => {
      const { data, error } = await supabase
        .from('Products')
        .update({ stock: newStock })
        .eq('id', product_id)
        .select()

      if (error) {
        throw error
      }

      return data
    },
    onSuccess: async (data) => {
      // After the mutation succeeds, invalidate the useProductsQuery
      await queryClient.invalidateQueries({ queryKey: ['products'] })

      await saveUserAction({
        action: data,
        short_description: `Updated Stock for Product: ${data[0]?.name}`,
      })
    },
  })
