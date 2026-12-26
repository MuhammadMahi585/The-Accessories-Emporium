import { LuCable, LuCamera, LuCpu, LuFan, LuGamepad2, LuHardDrive, LuHeadphones, LuKeyboard, LuLaptop, LuLayoutGrid, LuMemoryStick, LuMonitor, LuMouse, LuPackage, LuPlug, LuPrinter, LuProjector, LuSpeaker, LuTablet, LuTv, LuUsb, LuWatch, LuWifi } from "react-icons/lu";

// The first pattern that fits a category's name gives its icon.
const ICONS = [
  [/headset|headphone|earphone|earbud|\bmic\b/i, LuHeadphones], [/keyboard/i, LuKeyboard], [/\b(mouse|mice)\b/i, LuMouse], [/usb|flash/i, LuUsb], [/hard drive|\bssd\b|solid.state/i, LuHardDrive], [/memory|\bram\b/i, LuMemoryStick],
  [/cartridge|toner|printer|scanner/i, LuPrinter], [/monitor|\blcd\b|\bled\b/i, LuMonitor], [/speaker/i, LuSpeaker], [/camera|drone|webcam/i, LuCamera], [/laptop/i, LuLaptop], [/tablet/i, LuTablet], [/gaming/i, LuGamepad2],
  [/network|wi-?fi|router/i, LuWifi], [/processor|motherboard|graphic|desktop/i, LuCpu], [/cool/i, LuFan], [/power/i, LuPlug], [/projector|presenter/i, LuProjector], [/watch/i, LuWatch], [/\btv\b|stream/i, LuTv], [/peripheral|accessor/i, LuCable],
];

export default function CategoryIcon({ name, className }) {
  const Icon = name ? ICONS.find(([pattern]) => pattern.test(name))?.[1] || LuPackage : LuLayoutGrid;
  return <Icon aria-hidden="true" className={className} />;
}
