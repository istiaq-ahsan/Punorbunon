import NavigationList from './NavigationList.jsx';

export default function BottomTabs({ items }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[30] border-t border-line bg-surface shadow-md md:hidden">
      <NavigationList
        className="mx-auto grid max-w-[1200px] gap-1 px-2 py-2"
        items={items}
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      />
    </div>
  );
}
