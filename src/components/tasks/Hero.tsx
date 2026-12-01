import { motion } from 'framer-motion'

export function Hero() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 }}
      className="py-4 md:py-6"
    >
      <h1 className="text-3xl font-semibold tracking-tight text-heading md:text-4xl">
        Make things{' '}
        <em className="font-serif text-[2.25rem] font-normal italic text-[#6D5BD0] md:text-[2.5rem]">
          simple
        </em>
        .
      </h1>
      <p className="mt-2 max-w-xl text-sm text-muted md:text-base">
        Tasks and focus in one calm workspace — synced to your account.
      </p>
    </motion.div>
  )
}
