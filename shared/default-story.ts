import type { StoryConfig } from './types/experience'

export const DEFAULT_STORY: StoryConfig = {
  recipientNickname: 'Bé yêu của anh',
  passcode: '',
  greetingWhisper: 'Có một bầu trời nhỏ anh cất giữ chỉ dành riêng cho em tối nay...',
  candleWishPrompt: 'Nhắm mắt lại một chút nhé, ước một điều thật dịu dàng cho tuổi mới của em...',
  letterTitle: 'Gửi cô gái anh thương thật nhiều',
  letterParagraphs: [
    'Chúc mừng sinh nhật tuổi mới thật rực rỡ nhé, bé yêu của anh! Từ những ngày đầu tụi mình mới quen cho đến khi chính thức nắm tay bên nhau, từng khoảnh khắc có em đều khiến cuộc sống của anh trở nên ấm áp và đáng mong chờ hơn rất nhiều.',
    'Anh thương lắm cô gái nhỏ dễ thương, hay cười tít mắt, thỉnh thoảng lại hay làm nũng và hễ bị anh trêu là hai má lại đỏ ửng lên. Chính nét đáng yêu và chân thành ấy đã làm anh rung động từ lần đầu đến tận bây giờ.',
    'Bước sang tuổi mới thật đẹp, anh không mong gì lớn lao hơn ngoài việc em sẽ luôn thật vui vẻ, luôn được sống đúng là chính mình, và lúc nào cũng cảm thấy hạnh phúc — vì phía sau luôn có anh ở đây lắng nghe, cưng chiều và thương em thật nhiều.',
  ],
  letterSignature: 'Thương em thật nhiều ❤️',
  voiceNoteUrl: '',
}

export const DEFAULT_CAPTION_POOL: readonly string[] = [
  'Nụ cười làm anh say nắng 🌸',
  'Cô gái hay đỏ mặt đáng yêu 🥰',
  'Khoảnh khắc làm nũng cưng xỉu 💕',
  'Mảnh ký ức lấp lánh của tụi mình ✨',
  'Bình yên những ngày bên em 💖',
  'Thương nét rạng rỡ tuổi mới 🎂',
  'Có em bên cạnh thật vui 🌟',
  'Mãi giữ nụ cười này nhé em 💌',
]
