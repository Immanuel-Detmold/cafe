import { type Category } from '@/data/useProductCategories'
import { getContrastTextColor } from '@/generalHelperFunctions/colorHelperFunctions'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type CategorySidebarProps = {
  /** Count for "Alle" (all unfiltered products) */
  totalProductCount: number
  dataCategories: Category[] | undefined
  productCountByCategory: Record<string, number>
  colorMap: Record<string, string>
  selectedCategories: string[]
  /** null => "Alle" (no filter) */
  onSelectCategory: (category: string | null) => void
}

/** Single-select category list — only on wide screens (tablet+) */
const CategorySidebar = ({
  totalProductCount,
  dataCategories,
  productCountByCategory,
  colorMap,
  selectedCategories,
  onSelectCategory,
}: CategorySidebarProps) => (
  <aside className="hidden shrink-0 md:block md:w-44 lg:w-52">
    <div className="bg-background sticky top-16 max-h-[calc(100vh-5rem)] space-y-1 overflow-y-auto pt-2">
      <Button
        variant="ghost"
        className={`w-full justify-between ${
          selectedCategories.length === 0
            ? 'bg-amber-600 text-white hover:bg-amber-600 hover:text-white'
            : ''
        }`}
        onClick={() => onSelectCategory(null)}
      >
        <span className="truncate">Alle</span>
        <Badge variant="secondary" className="ml-2 shrink-0">
          {totalProductCount}
        </Badge>
      </Button>
      {dataCategories
        ?.filter(
          (category) =>
            category.category !== 'Werbung' &&
            (productCountByCategory[category.category] ?? 0) > 0,
        )
        .map((category) => {
          const color = colorMap[category.category] ?? '#f59e0b'
          const isSelected = selectedCategories[0] === category.category
          return (
            <Button
              key={category.category}
              variant="ghost"
              className={`w-full justify-between ${
                isSelected
                  ? 'hover:text-white hover:brightness-90'
                  : 'border-l-2'
              }`}
              style={
                isSelected
                  ? {
                      backgroundColor: color,
                      color: getContrastTextColor(color),
                    }
                  : { borderColor: color }
              }
              onClick={() => onSelectCategory(category.category)}
            >
              <span className="truncate">{category.category}</span>
              <Badge variant="secondary" className="ml-2 shrink-0">
                {productCountByCategory[category.category] ?? 0}
              </Badge>
            </Button>
          )
        })}
    </div>
  </aside>
)

export default CategorySidebar
