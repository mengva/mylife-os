/** Emoji offered by the chat picker, by category. The first emoji is the category's tab icon. */
const list = (emojis: string) => emojis.split(" ")

export const EMOJI_CATEGORIES = [
  {
    id: "smileys",
    labelKey: "emojiSmileys",
    emojis: list(
      "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😚 😋 😛 😜 🤪 😝 🤗 🤭 🤫 🤔 🤐 😐 😑 😶 😏 😒 🙄 😬 😔 😪 😴 😷 🤒 🤕 🤢 🤧 🥵 🥶 🥴 🤯 🥳 😎 🤓 😕 😟 🙁 😮 😲 😳 🥺 😨 😰 😥 😢 😭 😱 😖 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 💀 💩 🤡 👻 👽 🤖"
    ),
  },
  {
    id: "gestures",
    labelKey: "emojiGestures",
    emojis: list(
      "👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 👏 🙌 👐 🤲 🤝 🙏 ✊ 👊 🤛 🤜 💪 ✍️ 💅 🤳 👀 🙋 🙆 🙅 🤷 🤦 🙇 💃 🕺 🏃"
    ),
  },
  {
    id: "hearts",
    labelKey: "emojiHearts",
    emojis: list("❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 💌 💋 💯 💢 💥 💫 💦 💤 💬 ✨ ⭐ 🌟 🔥"),
  },
  {
    id: "animals",
    labelKey: "emojiAnimals",
    emojis: list(
      "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🦆 🦉 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🐠 🐬 🐳 🐘 🐃 🌸 🌹 🌻 🌷 🌴 🌵 🍀 🌈 ☀️ 🌙 ☁️ 🌧️ ⛈️ ❄️"
    ),
  },
  {
    id: "food",
    labelKey: "emojiFood",
    emojis: list(
      "🍚 🍜 🍲 🍛 🍣 🍱 🥟 🍢 🍗 🍖 🥩 🍔 🍟 🍕 🌭 🥪 🌮 🥗 🍳 🥚 🍞 🥐 🧀 🌶️ 🌽 🥑 🍅 🍎 🍌 🍉 🍇 🍓 🍍 🥭 🥥 🍊 🍰 🎂 🍩 🍪 🍫 🍦 🍿 ☕ 🍵 🥤 🧋 🍺 🍻 🥂 🍷"
    ),
  },
  {
    id: "activities",
    labelKey: "emojiActivities",
    emojis: list(
      "⚽ 🏀 🏐 🎾 🏸 🏓 🥊 🏆 🥇 🎯 🎮 🎲 🎨 🎬 🎤 🎧 🎵 🎶 🎸 🎹 🥁 🎉 🎊 🎁 🎈 🎄 🎆 🏕️ 🏖️ 🏠 🏫 🏥 🚗 🏍️ 🚌 🚲 ✈️ 🚀 🚢 🗺️"
    ),
  },
  {
    id: "objects",
    labelKey: "emojiObjects",
    emojis: list(
      "💡 📱 💻 ⌨️ 📷 📺 ⏰ ⏳ 📅 📌 📎 ✏️ 📝 📚 📖 💼 📦 📈 📊 💰 💵 💳 🔑 🔒 🔔 🔍 🔧 🛒 💊 👓 👕 👟 👑 💍 ✅ ❌ ❓ ❗ ⚠️ 🚫 ➕ 🆗"
    ),
  },
] as const satisfies ReadonlyArray<{ id: string; labelKey: string; emojis: string[] }>

export type EmojiCategoryId = (typeof EMOJI_CATEGORIES)[number]["id"]
