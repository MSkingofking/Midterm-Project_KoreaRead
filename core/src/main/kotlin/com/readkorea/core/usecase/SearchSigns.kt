package com.readkorea.core.usecase

import com.readkorea.core.model.Verdict
import java.text.Normalizer
import java.util.Locale

data class SearchRecord(val id: String, val deckId: String, val korean: String,
    val meaning: String, val aliases: List<String>, val status: Verdict?)
enum class SearchFilter { ALL, LEARNING, MASTERED }

object SearchSigns {
    fun find(records: List<SearchRecord>, wallet: Wallet, query: String, filter: SearchFilter): List<String> {
        val needle = normalize(query)
        return records.asSequence()
            .filter { DemoWallet.canAccess(it.deckId, wallet) }
            .filter { when (filter) {
                SearchFilter.ALL -> true
                SearchFilter.LEARNING -> it.status == Verdict.PRACTICE
                SearchFilter.MASTERED -> it.status == Verdict.KNOWN
            } }
            .filter { needle.isEmpty() || sequenceOf(it.korean, it.meaning).plus(it.aliases.asSequence())
                .any { candidate -> normalize(candidate).contains(needle) } }
            .map { it.id }.toList()
    }
    private fun normalize(text: String) = Normalizer.normalize(text, Normalizer.Form.NFKC)
        .lowercase(Locale.ROOT).trim()
}
